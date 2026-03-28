from langchain.agents import create_agent
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.agents.middleware import SummarizationMiddleware
from langgraph.checkpoint.memory import InMemorySaver

from src.agents.prompts import (
    security_researcher_prompt,
    security_tester_prompt,
    summarizer_prompt,
)
from src.config import config
from src.agents.states import SecurityResearcherOutput
from src.agents.tools import list_files, read_file, execute_command


llm = ChatGoogleGenerativeAI(
    model=config.llm.model_name,
    temperature=config.llm.temperature,
    top_k=config.llm.top_k,
    top_p=config.llm.top_p,
    google_api_key=config.llm.api_key,
)

security_researcher = create_agent(
    llm,
    middleware=[SummarizationMiddleware(llm, messages_to_keep=2)],
    response_format=SecurityResearcherOutput,
    system_prompt=security_researcher_prompt,
    checkpointer=InMemorySaver(),
    tools=[list_files, read_file],
)

security_tester = create_agent(
    llm,
    middleware=[SummarizationMiddleware(llm, messages_to_keep=10)],
    system_prompt=security_tester_prompt,
    checkpointer=InMemorySaver(),
    tools=[list_files, read_file, execute_command],
)

summary_agent = create_agent(
    llm,
    system_prompt=summarizer_prompt,
    checkpointer=InMemorySaver(),
)
