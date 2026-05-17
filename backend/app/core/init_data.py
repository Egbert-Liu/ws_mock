from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.role import Role
from app.models.user import User
from app.core.security import get_password_hash


async def init_data(db: AsyncSession):
    result = await db.execute(select(Role).where(Role.name == "super_admin"))
    if not result.scalar_one_or_none():
        roles = [
            Role(name="super_admin", permissions=["all"]),
            Role(name="admin", permissions=["manage_users", "manage_resources", "view_all"]),
            Role(name="user", permissions=["manage_own_resources", "view_own"]),
            Role(name="readonly", permissions=["view_own"]),
        ]
        for role in roles:
            db.add(role)
        await db.commit()

    result = await db.execute(select(User).where(User.username == "admin"))
    if not result.scalar_one_or_none():
        result = await db.execute(select(Role).where(Role.name == "super_admin"))
        admin_role = result.scalar_one()
        admin = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
            email="admin@example.com",
            role_id=admin_role.id,
            is_active=True,
            create_by="system",
        )
        db.add(admin)
        await db.commit()
