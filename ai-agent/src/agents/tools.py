import httpx
from langchain.tools import tool
from loguru import logger

BASE_URL = "http://localhost:5000"


@tool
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
            return f"STDOUT: {result.get('stdout', '')}\nSTDERR: {result.get('stderr', '')}"
    except Exception as e:
        logger.error(f"Error executing command: {e}")
        return f"Error: {str(e)}"


@tool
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


@tool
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
