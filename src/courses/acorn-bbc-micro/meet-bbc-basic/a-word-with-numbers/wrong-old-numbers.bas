    1 REM expect: both carriages in the same place
   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PROCcarriage(9,16)
   50 PROCcarriage(17,16)
   60 PRINT TAB(0,24);
   70 END
   80 DEF PROCrails
   90 FOR n%=0 TO 39
  100 PRINT TAB(n%,20);"="
  110 NEXT
  120 ENDPROC
  130 DEF PROCengine
  140 COLOUR 129
  150 PRINT TAB(5,15);"   "
  160 PRINT TAB(5,16);"   "
  170 PRINT TAB(2,16);" "
  180 PRINT TAB(1,17);"       "
  190 PRINT TAB(1,18);"       "
  200 COLOUR 128
  210 PRINT TAB(2,19);"O   O"
  220 ENDPROC
  230 DEF PROCcarriage(x%,y%)
  240 COLOUR 129
  250 PRINT TAB(9,16);"       "
  260 PRINT TAB(9,17);"       "
  270 PRINT TAB(9,18);"       "
  280 COLOUR 128
  290 PRINT TAB(10,19);"O   O"
  300 ENDPROC
