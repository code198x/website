   1 REM expect: Only a 1
  10 INPUT "Press ENTER to roll ";r$
  20 RANDOMIZE
  30 LET t=0
  40 FOR n=1 TO 20
  50 LET d=INT (RND*6)+1
  60 LET t=0
  70 IF d>1 THEN LET t=t+d
  80 PRINT "Roll ";d;"  Total ";t
  90 NEXT n
