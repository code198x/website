    1 REM expect: 2 times
   10 MODE 1
   20 PROCshape(2,16)
   30 PROCshape(9,18)
   40 PRINT TAB(0,24);
   50 END
   60 DEF PROCshape(x%,y%)
   70 COLOUR 130
   80 PRINT TAB(x%+2,y%);" "
   90 PRINT TAB(x%+1,y%+1);"   "
  100 PRINT TAB(x%,y%+2);"     "
  110 COLOUR 129
  120 PRINT TAB(x%+2,y%+3);" "
  130 COLOUR 128
  140 ENDPROC
