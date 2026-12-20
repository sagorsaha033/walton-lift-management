from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    employee_id: str
    full_name: str
    email: str
    role: str

    model_config = {"from_attributes": True}