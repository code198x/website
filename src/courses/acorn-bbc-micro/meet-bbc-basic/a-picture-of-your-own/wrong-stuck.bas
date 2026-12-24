    1 REM expect: didn't move
   10 MODE 1
   20 PROCshape(2,16)
   30 PROCshape(9,18)
   40 PROCshape(17,15)
   50 PROCshape(24,18)
   60 PROCshape(32,16)
   70 PRINT TAB(0,24);
   80 END
   90 DEF PROCshape(x%,y%)
  100 COLOUR 130
  110 PRINT TAB(4+2,y%);" "
  120 PRINT TAB(4+1,y%+1);"   "
  130 PRINT TAB(4,y%+2);"     "
  140 COLOUR 129
  150 PRINT TAB(4+2,y%+3);" "
  160 COLOUR 128
  170 ENDPROC
