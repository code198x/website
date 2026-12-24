   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PROCcarriage(17,16):PROCcarriage(9,16)
   50 PRINT TAB(0,24);
   60 END
   70 DEF PROCrails
   80 FOR n%=0 TO 39
   90 PRINT TAB(n%,20);"="
  100 NEXT
  110 ENDPROC
  120 DEF PROCengine
  130 COLOUR 129
  140 PRINT TAB(5,15);"   "
  150 PRINT TAB(5,16);"   "
  160 PRINT TAB(2,16);" "
  170 PRINT TAB(1,17);"       "
  180 PRINT TAB(1,18);"       "
  190 COLOUR 128
  200 PRINT TAB(2,19);"O   O"
  210 ENDPROC
  220 DEF PROCcarriage(across%,down%)
  230 PRINT TAB(across%+1,down%+3);"O   O"
  240 COLOUR 129
  250 FOR row%=0 TO 2
  260 PRINT TAB(across%,down%+row%);"       "
  270 NEXT
  280 COLOUR 128
  290 ENDPROC
