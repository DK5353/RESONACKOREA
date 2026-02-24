import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register(client: AsyncClient):
    resp = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "test@resonac.com",
            "password": "password123",
            "username": "testuser",
            "department": "관리부",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "success"
    assert data["data"]["user"]["username"] == "testuser"
    assert data["data"]["user"]["department"] == "관리부"
    assert "access_token" in data["data"]
    assert "refresh_token" in data["data"]


@pytest.mark.asyncio
async def test_register_default_department(client: AsyncClient):
    resp = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "nodept@resonac.com",
            "password": "password123",
            "username": "nodeptuser",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["data"]["user"]["department"] == "생산기술"


@pytest.mark.asyncio
async def test_register_duplicate_email(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "dup@resonac.com",
            "password": "password123",
            "username": "user1",
        },
    )
    resp = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "dup@resonac.com",
            "password": "password123",
            "username": "user2",
        },
    )
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_login(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "login@resonac.com",
            "password": "password123",
            "username": "loginuser",
        },
    )
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email_or_username": "login@resonac.com", "password": "password123"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["data"]["user"]["username"] == "loginuser"


@pytest.mark.asyncio
async def test_login_with_username(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "uname@resonac.com",
            "password": "password123",
            "username": "unameuser",
        },
    )
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email_or_username": "unameuser", "password": "password123"},
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "wrong@resonac.com",
            "password": "password123",
            "username": "wronguser",
        },
    )
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email_or_username": "wrong@resonac.com", "password": "wrongpass"},
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_refresh_token(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "refresh@resonac.com",
            "password": "password123",
            "username": "refreshuser",
        },
    )
    refresh_token = reg.json()["data"]["refresh_token"]
    resp = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_token},
    )
    assert resp.status_code == 200
    assert "access_token" in resp.json()["data"]


@pytest.mark.asyncio
async def test_get_me(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "me@resonac.com",
            "password": "password123",
            "username": "meuser",
        },
    )
    token = reg.json()["data"]["access_token"]
    resp = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["username"] == "meuser"


@pytest.mark.asyncio
async def test_get_me_unauthorized(client: AsyncClient):
    resp = await client.get("/api/v1/users/me")
    assert resp.status_code == 401
