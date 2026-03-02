@echo off
REM Script helper to run npm commands with full path

set NODE_PATH=C:\Program Files\nodejs
set PATH=%NODE_PATH%;%PATH%

"%NODE_PATH%\npm.cmd" %*
