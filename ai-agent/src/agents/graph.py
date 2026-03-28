from langgraph.graph import StateGraph, END
from loguru import logger
import httpx


from src.agents.states import AgentState
from src.agents.agents import security_researcher, security_tester, summary_agent

BASE_URL = "http://localhost:5000"


async def execute_command(workspace_id: str, cmd: str) -> str:
    """
    Executes a bash command in the terminal of a specific Daytona workspace.
    Args:
        workspace_id: The ID of the workspace.
        cmd: The bash command to execute (e.g., 'ls -la', 'chmod +x exploit.sh').
    """
    url = f"{BASE_URL}/audit/{workspace_id}/execute"
    payload = {"cmd": cmd}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            result = response.json()
            return result
    except Exception as e:
        logger.error(f"Error executing command: {e}")
        return f"Error: {str(e)}"


async def researcher_node(state: AgentState):
    logger.info("--- 🕵️ RESEARCHER: Analyzing code ---")
    response = await security_researcher.ainvoke(
        {
            "messages": f"Analyze this code and find vulnerabilities: {state.project_code}"
        },
        {"configurable": {"thread_id": state.thread_id}},
    )
    print(response["structured_response"], "\n\n\n")
    state.vulnerabilities = response["structured_response"].vulnerabilities
    return state


async def tester_node(state: AgentState):
    logger.info("--- 🛠️ TESTER: Running dynamic tests in Daytona ---")
    all_logs = []

    for vuln in state.vulnerabilities:
        test_input = (
            f"Test vulnerability: {vuln.name} in {vuln.target}. "
            f"Context: {state.project_code}. "
        )

        res = await security_tester.ainvoke(
            {"messages": test_input}, {"configurable": {"thread_id": state.thread_id}}
        )
        log = await execute_command(state.workspace_id, res["messages"][-1].content)
        print(res["messages"][-1].content, "\n\n\n")
        print(log, "\n\n\n")
        all_logs.append(f"Result for {vuln.name}, command {res}: {log}")

    print(all_logs, "\n\n\n")
    state.test_logs = all_logs
    return state


async def summarizer_node(state: AgentState):
    logger.info("--- 📝 SUMMARIZER: Finalizing report ---")
    summary_input = (
        f"Based on the researcher's findings: {state.vulnerabilities} "
        f"and these test execution logs: {state.test_logs}, "
        "provide a final security assessment and fixes."
    )
    response = await summary_agent.ainvoke(
        {"messages": summary_input}, {"configurable": {"thread_id": state.thread_id}}
    )

    print(response["messages"][-1].content, "\n\n\n")
    state.final_report = response["messages"][-1].content
    return state


workflow = StateGraph(AgentState)

workflow.add_node("researcher", researcher_node)
workflow.add_node("tester", tester_node)
workflow.add_node("summarizer", summarizer_node)

workflow.set_entry_point("researcher")
workflow.add_edge("researcher", "tester")
workflow.add_edge("tester", "summarizer")
workflow.add_edge("summarizer", END)

grap_app = workflow.compile()

# --- ПРИМЕР ЗАПУСКА ---
# initial_state = {
#     "project_code": "...",
#     "test_logs": [],
#     "vulnerabilities": []
# }
# result = app.invoke(initial_state)
# print(result['final_report'])
