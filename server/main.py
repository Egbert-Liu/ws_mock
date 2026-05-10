from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Any
import json
import os
from datetime import datetime

app = FastAPI(title="智能助手 WebSocket 长链路模拟工具 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(__file__), "../data")
CASES_FILE = os.path.join(DATA_DIR, "cases.json")
LOGS_FILE = os.path.join(DATA_DIR, "logs.json")

case_id_counter = int(datetime.now().timestamp())

def init_db():
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(CASES_FILE):
        with open(CASES_FILE, "w", encoding="utf-8") as f:
            json.dump([], f)
    if not os.path.exists(LOGS_FILE):
        with open(LOGS_FILE, "w", encoding="utf-8") as f:
            json.dump([], f)

def read_cases() -> list:
    try:
        with open(CASES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return []

def write_cases(data: list):
    with open(CASES_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def read_logs() -> list:
    try:
        with open(LOGS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return []

def write_logs(data: list):
    with open(LOGS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

class TestCase(BaseModel):
    name: str = "新建用例"
    employeeId: str
    config: dict = {}
    templates: list = []
    variables: dict = {}
    responseRules: list = []

@app.get("/api/cases")
def get_cases(employeeId: str):
    if not employeeId:
        raise HTTPException(status_code=400, detail="缺少 employeeId")
    cases = read_cases()
    user_cases = [c for c in cases if c["employeeId"] == employeeId]
    return sorted(user_cases, key=lambda x: x.get("updatedAt", ""), reverse=True)

@app.get("/api/cases/{case_id}")
def get_case(case_id: str):
    cases = read_cases()
    tc = next((c for c in cases if c["id"] == case_id), None)
    if not tc:
        raise HTTPException(status_code=404, detail="用例不存在")
    return tc

@app.post("/api/cases")
def create_case(case: TestCase):
    global case_id_counter
    cases = read_cases()
    case_data = case.dict()
    case_id_counter += 1
    tc = {
        **case_data,
        "id": str(case_id_counter),
        "createdAt": datetime.now().isoformat(),
        "updatedAt": datetime.now().isoformat()
    }
    cases.append(tc)
    write_cases(cases)
    return tc

@app.put("/api/cases/{case_id}")
def update_case(case_id: str, case: dict):
    cases = read_cases()
    idx = next((i for i, c in enumerate(cases) if c["id"] == case_id), -1)
    if idx == -1:
        raise HTTPException(status_code=404, detail="用例不存在")
    cases[idx] = {**cases[idx], **case, "updatedAt": datetime.now().isoformat()}
    write_cases(cases)
    return cases[idx]

@app.delete("/api/cases/{case_id}")
def delete_case(case_id: str):
    cases = read_cases()
    idx = next((i for i, c in enumerate(cases) if c["id"] == case_id), -1)
    if idx == -1:
        raise HTTPException(status_code=404, detail="用例不存在")
    cases.pop(idx)
    write_cases(cases)
    return {"message": "删除成功"}

@app.post("/api/cases/import")
def import_cases(employeeId: str, cases: List[dict]):
    if not employeeId or not cases:
        raise HTTPException(status_code=400, detail="参数错误")
    
    global case_id_counter
    all_cases = read_cases()
    imported = []
    
    for item in cases:
        case_id_counter += 1
        tc = {
            **item,
            "employeeId": employeeId,
            "id": str(case_id_counter),
            "createdAt": datetime.now().isoformat(),
            "updatedAt": datetime.now().isoformat()
        }
        all_cases.append(tc)
        imported.append(tc)
    
    write_cases(all_cases)
    return {"message": f"成功导入 {len(imported)} 个用例", "data": imported}

@app.post("/api/cases/export")
def export_cases(employeeId: str, caseIds: Optional[List[str]] = []):
    if not employeeId:
        raise HTTPException(status_code=400, detail="缺少 employeeId")
    
    cases = read_cases()
    user_cases = [c for c in cases if c["employeeId"] == employeeId]
    
    if caseIds and len(caseIds) > 0:
        user_cases = [c for c in user_cases if c["id"] in caseIds]
    
    export_data = []
    for c in user_cases:
        data = {k: v for k, v in c.items() if k not in ["id", "createdAt", "updatedAt"]}
        export_data.append(data)
    
    return {"data": export_data}

@app.get("/api/logs")
def get_logs(employeeId: str):
    if not employeeId:
        raise HTTPException(status_code=400, detail="缺少 employeeId")
    logs = read_logs()
    user_logs = [l for l in logs if l["employeeId"] == employeeId]
    return sorted(user_logs, key=lambda x: x.get("createdAt", ""), reverse=True)[:50]

@app.post("/api/logs")
def create_log(log: dict):
    logs = read_logs()
    log_data = {
        **log,
        "id": str(int(datetime.now().timestamp())) + str(hash(str(log))),
        "createdAt": datetime.now().isoformat()
    }
    logs.append(log_data)
    write_logs(logs)
    return log_data

@app.delete("/api/logs")
def delete_logs(employeeId: str):
    if not employeeId:
        raise HTTPException(status_code=400, detail="缺少 employeeId")
    logs = read_logs()
    logs = [l for l in logs if l["employeeId"] != employeeId]
    write_logs(logs)
    return {"message": "清除成功"}

@app.get("/api/health")
def health_check():
    return {"status": "ok", "uptime": "running"}

init_db()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=3001)
