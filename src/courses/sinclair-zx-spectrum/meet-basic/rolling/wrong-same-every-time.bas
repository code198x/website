   1 REM expect: RANDOMIZE
  10 INPUT "Press ENTER to roll ";r$
  30 FOR n=1 TO 60
  40 PRINT INT (RND*6)+1;" ";
  50 NEXT n
