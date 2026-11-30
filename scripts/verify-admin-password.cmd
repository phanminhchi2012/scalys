@echo off
setlocal
set "CRYPTO_DIR=%USERPROFILE%\.m2\repository\org\springframework\security\spring-security-crypto"
if not exist "%CRYPTO_DIR%" (
    echo Spring Security dependency missing. Run mvnw.cmd -q -DskipTests package first.
    exit /b 1
)
set "CRYPTO_JAR="
for /r "%CRYPTO_DIR%" %%F in (spring-security-crypto-*.jar) do if not defined CRYPTO_JAR set "CRYPTO_JAR=%%F"
if not defined CRYPTO_JAR (
    echo Spring Security dependency missing. Run mvnw.cmd -q -DskipTests package first.
    exit /b 1
)
if /I "%~1"=="--local" (
    java.exe --class-path "%CRYPTO_JAR%" "%~dp0VerifyAdminPassword.java" --local "%~dp0..\local-dev.properties"
) else (
    java.exe --class-path "%CRYPTO_JAR%" "%~dp0VerifyAdminPassword.java"
)
