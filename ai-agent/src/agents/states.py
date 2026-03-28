from typing import List
from pydantic import BaseModel, Field


class Vulnerability(BaseModel):
    name: str = Field(description="Vulnerability name")
    target: str = Field(description="Target file where the vulnerability was found")


class SecurityResearcherOutput(BaseModel):
    vulnerabilities: list[Vulnerability] = Field(description="List of vulnerabilities")


class AgentState(BaseModel):
    project_code: str
    vulnerabilities: List[Vulnerability] = []
    test_logs: List[str] = []
    final_report: str = ""
    thread_id: str = ""
    workspace_id: str = ""
