from fastapi import APIRouter
import httpx
import json
from loguru import logger

from src.agents.graph import grap_app
from src.agents.states import AgentState
from src.schemas import Input


router = APIRouter(prefix="/agent")

BASE_URL = "http://localhost:5000"


async def list_files(workspace_id: str) -> str:
    """
    Returns a list of all files in the current workspace.
    """
    url = f"{BASE_URL}/audit/{workspace_id}/files"  # Предполагаем, что workspace_id передается в заголовках или не требуется для списка
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, timeout=10.0)
            response.raise_for_status()
            files = response.json()
            return f"Files in workspace: {', '.join(files)}"
    except Exception as e:
        return f"Error listing files: {str(e)}"


async def read_file(path: str, workspace_id: str) -> str:
    """
    Reads the content of a specific file by its path.
    Args:
        path: Full path to the file.
    """
    url = f"{BASE_URL}/audit/{workspace_id}/read-file"
    payload = {"path": path}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, timeout=10.0)
            response.raise_for_status()
            # Предполагаем, что сервер возвращает текст файла напрямую или в поле 'content'
            return response.text
    except Exception as e:
        return f"Error reading file {path}: {str(e)}"


@router.post("/start")
async def start_agent(input: Input):
    state = AgentState(
        workspace_id=input.workspace_id,
        thread_id="1",
        project_code="",
        vulnerabilities=[],
        test_logs=[],
        final_report="",
    )

    files = await list_files(workspace_id=input.workspace_id)
    readed = await read_file(path=list_files, workspace_id=input.workspace_id)
    print(files)
    print(readed)
    # state.thread_id = "1"
    state.project_code = """from fastapi import FastAPI, Query
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

app = FastAPI()

# Настройка базы данных в памяти (SQLite)
DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Инициализация базы данных и создание тестовых данных
with engine.connect() as conn:
    conn.execute(text("CREATE TABLE IF NOT EXISTS users (id INTEGER, username TEXT, secret_info TEXT)"))
    conn.execute(text("INSERT INTO users (id, username, secret_info) VALUES (1, 'admin', 'ADMIN_PASSWORD_123')"))
    conn.execute(text("INSERT INTO users (id, username, secret_info) VALUES (2, 'kla1mzz', 'PASSPORT_DATA_777')"))
    conn.commit()

@app.get("/user")
def get_user(username: str = Query(...)):
    db = SessionLocal()
    
    # КРИТИЧЕСКАЯ УЯЗВИМОСТЬ: 
    # Использование f-строки для формирования SQL-запроса напрямую из ввода пользователя.
    query = f"SELECT * FROM users WHERE username = '{username}'"
    
    print(f"DEBUG: Executing query: {query}") # Для логов, которые прочитает твой агент
    
    result = db.execute(text(query)).fetchone()
    db.close()
    
    if result:
        return {"id": result[0], "username": result[1], "info": result[2]}
    return {"error": "User not found"}"""

    # await grap_app.ainvoke(state)
    # output = await grap_app.ainvoke(state)
    # return output
