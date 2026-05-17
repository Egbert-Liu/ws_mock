from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.api import auth, users, connections, templates, rules, cases, strategies, variables, tool_response
from app.core.database import engine, Base, create_database_if_not_exists, async_session
from app.core.config import settings
from app.core.init_data import init_data


@asynccontextmanager
async def lifespan(application: FastAPI):
    await create_database_if_not_exists()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with async_session() as session:
        await init_data(session)
    yield


app = FastAPI(title=settings.PROJECT_NAME, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(connections.router, prefix="/api/v1/connections", tags=["connections"])
app.include_router(templates.router, prefix="/api/v1/templates", tags=["templates"])
app.include_router(rules.router, prefix="/api/v1/rules", tags=["rules"])
app.include_router(cases.router, prefix="/api/v1/cases", tags=["cases"])
app.include_router(strategies.router, prefix="/api/v1/strategies", tags=["strategies"])
app.include_router(variables.router, prefix="/api/v1/variables", tags=["variables"])
app.include_router(tool_response.router, prefix="/api/v1/tool-response", tags=["tool-response"])


@app.get("/api/v1/health")
async def health_check():
    return {"code": 200, "msg": "ok", "data": {"status": "healthy"}}
