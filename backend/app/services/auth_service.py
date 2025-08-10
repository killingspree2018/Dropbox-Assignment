from typing import Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.schemas.user import UserCreate
from app.utils.security import verify_password, get_password_hash, create_token_response


class AuthService:
    @staticmethod
    def create_user(db: Session, user_data: UserCreate) -> User:
        """
        Create a new user
        """
        # Check if username already exists
        if db.query(User).filter(User.username == user_data.username).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        
        # Check if email already exists
        if db.query(User).filter(User.email == user_data.email).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create new user
        hashed_password = get_password_hash(user_data.password)
        db_user = User(
            username=user_data.username,
            email=user_data.email,
            password_hash=hashed_password
        )
        
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        return db_user

    @staticmethod
    def authenticate_user(db: Session, username: str, password: str) -> Optional[User]:
        """
        Authenticate user with username and password
        """
        user = db.query(User).filter(User.username == username).first()
        
        if not user:
            return None
        
        if not user.is_active:
            return None
            
        if not verify_password(password, user.password_hash):
            return None
            
        return user

    @staticmethod
    def get_user_by_username(db: Session, username: str) -> Optional[User]:
        """
        Get user by username
        """
        return db.query(User).filter(
            User.username == username,
            User.is_active == True
        ).first()

    @staticmethod
    def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
        """
        Get user by ID
        """
        return db.query(User).filter(
            User.id == user_id,
            User.is_active == True
        ).first()

    @staticmethod
    def login_user(db: Session, username: str, password: str) -> dict:
        """
        Login user and return token response
        """
        user = AuthService.authenticate_user(db, username, password)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Create token response
        token_data = create_token_response(user.username)
        
        # Add user info to response
        from app.schemas.user import UserResponse
        user_response = UserResponse.from_orm(user)
        
        return {
            **token_data,
            "user": user_response
        }

    @staticmethod
    def register_user(db: Session, user_data: UserCreate) -> dict:
        """
        Register new user and return token response
        """
        # Create user
        user = AuthService.create_user(db, user_data)
        
        # Create token response
        token_data = create_token_response(user.username)
        
        # Add user info to response
        from app.schemas.user import UserResponse
        user_response = UserResponse.from_orm(user)
        
        return {
            **token_data,
            "user": user_response
        }

    @staticmethod
    def deactivate_user(db: Session, user_id: int) -> bool:
        """
        Deactivate user account (soft delete)
        """
        user = db.query(User).filter(User.id == user_id).first()
        
        if not user:
            return False
        
        user.is_active = False
        db.commit()
        
        return True

    @staticmethod
    def update_user_password(db: Session, user_id: int, new_password: str) -> bool:
        """
        Update user password
        """
        user = db.query(User).filter(User.id == user_id).first()
        
        if not user:
            return False
        
        user.password_hash = get_password_hash(new_password)
        db.commit()
        
        return True