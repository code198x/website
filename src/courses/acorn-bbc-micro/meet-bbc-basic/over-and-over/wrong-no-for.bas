    1 REM expect: No such variable
   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PRINT TAB(0,24);
   50 END
   60 DEF PROCrails
   70 PRINT TAB(n%,20);"="
   80 NEXT
   90 ENDPROC
  100 DEF PROCengine
  110 COLOUR 129
  120 PRINT TAB(5,15);"   "
  130 PRINT TAB(5,16);"   "
  140 PRINT TAB(2,16);" "
  150 PRINT TAB(1,17);"       "
  160 PRINT TAB(1,18);"       "
  170 COLOUR 128
  180 PRINT TAB(2,19);"O   O"
  190 ENDPROC
