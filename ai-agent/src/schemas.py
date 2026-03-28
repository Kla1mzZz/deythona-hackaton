from pydantic import BaseModel


class Input(BaseModel):
    workspace_id: str

class Output(BaseModel):
    output: str