   1 REM expect: turn again
  10 BORDER 4: PAPER 4: CLS
  20 INPUT "First player? ";a$
  30 INPUT "Second player? ";b$
  40 RANDOMIZE
  50 LET a=0: LET b=0: LET p=1
  60 LET t=0: CLS
  70 PRINT a$;" ";a
  80 PRINT b$;" ";b
  90 IF p=1 THEN PRINT AT 3,0;a$;" to roll"
 100 IF p=2 THEN PRINT AT 3,0;b$;" to roll"
 110 LET d=INT (RND*6)+1
 120 PRINT AT 5,0;"Roll ";d
 130 IF d=1 THEN LET t=0
 140 IF d=1 THEN INPUT "Bust! Press ENTER ";r$: GO TO 180
 150 LET t=t+d: PRINT AT 6,0;"This turn ";t
 160 INPUT "ENTER to roll, b to bank ";r$
 170 IF r$<>"b" THEN GO TO 110
 180 IF p=1 THEN LET a=a+t
 190 IF p=2 THEN LET b=b+t
 200 IF a>=50 OR b>=50 THEN GO TO 300
 210 IF p=1 THEN LET p=2
 215 IF p=2 THEN LET p=1
 220 GO TO 60
 300 CLS
 310 PRINT a$;" ";a
 320 PRINT b$;" ";b
 330 IF p=1 THEN PRINT AT 3,0;a$;" wins!"
 340 IF p=2 THEN PRINT AT 3,0;b$;" wins!"
