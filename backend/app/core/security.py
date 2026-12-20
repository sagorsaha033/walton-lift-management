from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    """Turns a plain password into a safe one-way hash."""
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Checks a typed password against the stored hash."""
    try:
        return _hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False