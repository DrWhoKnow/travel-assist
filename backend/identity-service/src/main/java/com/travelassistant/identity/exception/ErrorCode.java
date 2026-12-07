package com.travelassistant.identity.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Uncategorized error", HttpStatus.BAD_REQUEST),
    USER_EXISTED(1002, "User existed", HttpStatus.BAD_REQUEST),
    USERNAME_INVALID(1003, "Username must be at least {min} characters", HttpStatus.BAD_REQUEST),
    INVALID_PASSWORD(1004, "Password must be at least {min} characters", HttpStatus.BAD_REQUEST),
    USER_NOT_EXISTED(1005, "User not existed", HttpStatus.NOT_FOUND),
    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    INVALID_DOB(1008, "Your age must be at least {min}", HttpStatus.BAD_REQUEST),
    INVALID_EMAIL(1009, "Invalid email address", HttpStatus.BAD_REQUEST),
    EMAIL_IS_REQUIRED(1009, "Email is required", HttpStatus.BAD_REQUEST),
    GOOGLE_TOKEN_INVALID(1010, "Google authentication failed", HttpStatus.UNAUTHORIZED),
    ACCOUNT_LOCKED(1011, "Account has been locked", HttpStatus.FORBIDDEN),
    ROLE_UPGRADE_REQUEST_INVALID(1012, "You already have this role or a pending request", HttpStatus.BAD_REQUEST),
    ROLE_UPGRADE_REQUEST_NOT_EXISTED(1013, "Role upgrade request not existed", HttpStatus.NOT_FOUND),
    ROLE_UPGRADE_REQUEST_ALREADY_REVIEWED(1014, "This request has already been reviewed", HttpStatus.BAD_REQUEST),
    CANNOT_DELETE_SELF(1015, "You cannot delete your own account", HttpStatus.BAD_REQUEST),
    OLD_PASSWORD_INCORRECT(1016, "Old password is incorrect", HttpStatus.BAD_REQUEST),
    ;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
