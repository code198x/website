    1 REM expect: columns 5, 6 and 7
   10 MODE 1
   20 PROCengine
   30 PRINT TAB(0,24);
   40 END
   50 DEF PROCengine
   60 COLOUR 129
   62 PRINT TAB(5,15);"    "
   64 PRINT TAB(5,16);"    "
   70 PRINT TAB(2,16);" "
   80 PRINT TAB(1,17);"       "
   90 PRINT TAB(1,18);"       "
  100 COLOUR 128
  110 PRINT TAB(2,19);"O   O"
  120 ENDPROC
