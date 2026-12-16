   1 REM expect: starts again
  10 INPUT "Press ENTER to start ";r$
  20 RANDOMIZE
  30 LET t=0
  40 LET d=INT (RND*6)+1
  50 PRINT "Roll ";d
  60 IF d=1 THEN LET t=0: PRINT "Bust!": GO TO 100
  70 LET t=t+d
  80 INPUT "ENTER to roll, b to bank ";r$
  90 IF r$<>"b" THEN GO TO 30
 100 PRINT "You keep ";t
