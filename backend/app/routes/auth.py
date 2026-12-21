from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import create_access_token, ensure_admin_exists, require_admin, verify_password
from ..database import get_db
from ..schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    db = get_db()
    ensure_admin_exists()

    admin = db.admins.find_one({"username": payload.username.strip()})
    if not admin or not verify_password(payload.password, admin.get("passwordHash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    token = create_access_token(admin["username"])
    return LoginResponse(accessToken=token, username=admin["username"])


@router.get("/me")
def get_me(username: str = Depends(require_admin)) -> dict[str, str]:
    return {"username": username, "role": "admin"}
