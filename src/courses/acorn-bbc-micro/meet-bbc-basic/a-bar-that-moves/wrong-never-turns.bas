    1 REM expect: turn
   10 MODE 1
   20 PROCmeter
   30 PRINT TAB(0,23);"Power: ";power%
   40 END
   50 DEF PROCmeter
   60 power%=0
   70 way%=1
   80 REPEAT
   90 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  100 PRINT TAB(power%,21);" "
  110 COLOUR 128
  120 power%=power%+way%
  130 key%=INKEY(2)
  140 UNTIL key%<>-1
  150 ENDPROC
