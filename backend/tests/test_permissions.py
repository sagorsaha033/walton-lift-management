from types import SimpleNamespace

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.api.permissions import require_roles
from app.core.roles import ADMIN, EMPLOYEE, MANAGER


def make_client(role_name: str | None) -> TestClient:
    """Builds a tiny app. role_name=None means nobody is logged in."""
    app = FastAPI()

    @app.get("/admin-only")
    def admin_only(user=Depends(require_roles(ADMIN))):
        return {"ok": True}

    @app.get("/staff")
    def staff(user=Depends(require_roles(ADMIN, MANAGER))):
        return {"ok": True}

    if role_name is not None:
        fake_user = SimpleNamespace(role=SimpleNamespace(name=role_name))
        app.dependency_overrides[get_current_user] = lambda: fake_user

    return TestClient(app)


@pytest.mark.parametrize(
    "role, path, expected",
    [
        (ADMIN, "/admin-only", 200),
        (MANAGER, "/admin-only", 403),
        (EMPLOYEE, "/admin-only", 403),
        (ADMIN, "/staff", 200),
        (MANAGER, "/staff", 200),
        (EMPLOYEE, "/staff", 403),
        (None, "/admin-only", 401),
        (None, "/staff", 401),
    ],
)
def test_role_access(role, path, expected):
    client = make_client(role)
    assert client.get(path).status_code == expected