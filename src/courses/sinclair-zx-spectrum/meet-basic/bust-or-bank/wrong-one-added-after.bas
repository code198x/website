   1 REM expect: added
  10 INPUT "Press ENTER to roll ";r$
  20 RANDOMIZE
  30 LET t=0
  40 FOR n=1 TO 20
  50 LET d=INT (RND*6)+1
  60 IF d=1 THEN LET t=0
  70 LET t=t+d
  80 PRINT "Roll ";d;"  Total ";t
  90 NEXT n
