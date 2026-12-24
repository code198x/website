    1 REM expect: whole train
   10 MODE 1
   20 INPUT "How many carriages",carriages%
   30 light%=RND(2)
   40 PROCrails
   50 PROCengine
   60 FOR n%=1 TO carriages%
   70 PROCcarriage(1+8*n%,16)
   80 NEXT
   90 PRINT TAB(0,24);
  100 END
  110 DEF PROCrails
  120 FOR n%=0 TO 39
  130 PRINT TAB(n%,20);"="
  140 NEXT
  150 ENDPROC
  160 DEF PROCengine
  170 COLOUR 129
  180 PRINT TAB(5,15);"   "
  190 PRINT TAB(5,16);"   "
  200 PRINT TAB(2,16);" "
  210 PRINT TAB(1,17);"       "
  220 PRINT TAB(1,18);"       "
  230 COLOUR 128
  240 PRINT TAB(2,19);"O   O"
  250 ENDPROC
  260 DEF PROCcarriage(x%,y%)
  270 LOCAL n%
  280 COLOUR 129
  290 PRINT TAB(x%,y%);"       "
  300 PRINT TAB(x%,y%+1);"       "
  310 PRINT TAB(x%,y%+2);"       "
  320 FOR n%=1 TO 5 STEP 2
  330 IF light%=1 THEN COLOUR 130 ELSE COLOUR 128
  340 PRINT TAB(x%+n%,y%+1);" "
  350 NEXT
  360 COLOUR 128
  370 PRINT TAB(x%+1,y%+3);"O   O"
  380 ENDPROC
