    1 REM expect: MODE 1
   10 MODE 5
   20 PROCshape(2,16)
   30 PRINT TAB(0,24);
   40 END
   50 DEF PROCshape(x%,y%)
   60 COLOUR 130
   70 PRINT TAB(x%+2,y%);" "
   80 PRINT TAB(x%+1,y%+1);"   "
   90 PRINT TAB(x%,y%+2);"     "
  100 COLOUR 129
  110 PRINT TAB(x%+2,y%+3);" "
  120 COLOUR 128
  130 ENDPROC
