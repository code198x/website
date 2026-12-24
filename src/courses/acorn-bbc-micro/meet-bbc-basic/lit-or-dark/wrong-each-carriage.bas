    1 REM expect: the same as the others in its carriage
   10 MODE 1
   20 INPUT "How many carriages",carriages%
   30 PROCrails
   40 PROCengine
   50 FOR n%=1 TO carriages%
   60 PROCcarriage(1+8*n%,16)
   70 NEXT
   80 PRINT TAB(0,24);
   90 END
  100 DEF PROCrails
  110 FOR n%=0 TO 39
  120 PRINT TAB(n%,20);"="
  130 NEXT
  140 ENDPROC
  150 DEF PROCengine
  160 COLOUR 129
  170 PRINT TAB(5,15);"   "
  180 PRINT TAB(5,16);"   "
  190 PRINT TAB(2,16);" "
  200 PRINT TAB(1,17);"       "
  210 PRINT TAB(1,18);"       "
  220 COLOUR 128
  230 PRINT TAB(2,19);"O   O"
  240 ENDPROC
  250 DEF PROCcarriage(x%,y%)
  260 LOCAL n%
  270 COLOUR 129
  280 PRINT TAB(x%,y%);"       "
  290 PRINT TAB(x%,y%+1);"       "
  300 PRINT TAB(x%,y%+2);"       "
  310 IF RND(2)=1 THEN COLOUR 130 ELSE COLOUR 128
  320 FOR n%=1 TO 5 STEP 2
  330 PRINT TAB(x%+n%,y%+1);" "
  340 NEXT
  350 COLOUR 128
  360 PRINT TAB(x%+1,y%+3);"O   O"
  370 ENDPROC
