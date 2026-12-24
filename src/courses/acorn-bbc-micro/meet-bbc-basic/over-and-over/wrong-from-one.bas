    1 REM expect: column 0 is bare
   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PRINT TAB(0,24);
   50 END
   60 DEF PROCrails
   70 FOR n%=1 TO 39
   80 PRINT TAB(n%,20);"="
   90 NEXT
  100 ENDPROC
  110 DEF PROCengine
  120 COLOUR 129
  130 PRINT TAB(5,15);"   "
  140 PRINT TAB(5,16);"   "
  150 PRINT TAB(2,16);" "
  160 PRINT TAB(1,17);"       "
  170 PRINT TAB(1,18);"       "
  180 COLOUR 128
  190 PRINT TAB(2,19);"O   O"
  200 ENDPROC
