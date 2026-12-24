    1 REM expect: column 14
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 end%=2+FNdistance(power%)
   60 PROCslide(end%,10)
   70 PRINT TAB(0,19);"Score: ";FNscore(end%)
   80 PRINT TAB(0,23);
   90 END
  100 DEF FNscore(x%)
  110 IF x%>38 THEN =-5
  120 IF x%<13 THEN =0
  130 IF (x%-13) MOD 5=0 THEN =0
  140 =(x%-13) DIV 5
  150 DEF FNdistance(power%)=INT(power%*power%*polish)
  160 DEF PROCmeter
  170 PRINT TAB(0,21);"                                       "
  180 power%=0
  190 way%=1
  200 *FX 15,1
  210 REPEAT
  220 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  230 PRINT TAB(power%,21);" "
  240 COLOUR 128
  250 power%=power%+way%
  260 IF power%=0 OR power%=38 THEN way%=-way%
  270 key%=INKEY(2)
  280 UNTIL key%<>-1
  290 ENDPROC
  300 DEF PROCslide(end%,y%)
  310 LOCAL x%
  320 x%=2
  330 REPEAT
  340 PROCrow(y%)
  350 IF x%<39 THEN PROCcoin(x%,y%)
  360 PROCwait(40/(end%-x%+4))
  370 x%=x%+1
  380 UNTIL x%>end% OR x%>39
  390 ENDPROC
  400 DEF PROCwait(t%)
  410 TIME=0
  420 REPEAT UNTIL TIME>=t%
  430 ENDPROC
  440 DEF PROCboard
  450 PRINT TAB(12,1);"SHOVE HA'PENNY"
  460 FOR x%=1 TO 5
  470 PRINT TAB(10+5*x%,5);x%
  480 NEXT
  490 FOR y%=7 TO 16
  500 PROCrow(y%)
  510 NEXT
  520 ENDPROC
  530 DEF PROCrow(y%)
  540 LOCAL x%
  550 COLOUR 130
  560 PRINT TAB(2,y%);"           "
  570 FOR x%=14 TO 34 STEP 5
  580 PRINT TAB(x%,y%);"    "
  590 NEXT
  600 COLOUR 128
  610 FOR x%=13 TO 38 STEP 5
  620 PRINT TAB(x%,y%);" "
  630 NEXT
  640 ENDPROC
  650 DEF PROCcoin(x%,y%)
  660 COLOUR 130
  670 COLOUR 0
  680 PRINT TAB(x%,y%);"O"
  690 COLOUR 128
  700 COLOUR 3
  710 ENDPROC
