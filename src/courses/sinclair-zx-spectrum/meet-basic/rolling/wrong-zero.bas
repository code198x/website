   1 REM expect: a 0
  10 INPUT "Press ENTER to roll ";r$
  20 RANDOMIZE
  30 FOR n=1 TO 60
  40 PRINT INT (RND*6);" ";
  50 NEXT n
