    1 REM expect: who won
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 one%=0
   40 two%=0
   50 PROCboard
   60 PROCscores
   70 FOR turn%=1 TO 10
   80 player%=2-turn% MOD 2
   90 PROCshove(6+turn%)
  100 IF player%=1 THEN one%=one%+score% ELSE two%=two%+score%
  110 PROCscores
  120 NEXT
  130 PRINT TAB(0,23);
  140 END
  150 DEF PROCshove(y%)
  160 PRINT TAB(0,y%);player%
  170 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  180 PROCmeter
  190 end%=2+FNdistance(power%)
  200 PROCslide(end%,y%)
  210 score%=FNscore(end%)
  220 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         "
  230 IF score%=0 THEN PRINT TAB(0,19);"No score                       "
  240 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            "
  250 PROCwait(150)
  260 ENDPROC
  270 DEF PROCscores
  280 PRINT TAB(0,3);"Player 1: ";one%;"  "
  290 PRINT TAB(26,3);"Player 2: ";two%;"  "
  300 ENDPROC
  310 DEF FNscore(x%)
  320 IF x%>38 THEN =-5
  330 IF x%<13 THEN =0
  340 IF (x%-13) MOD 5=0 THEN =0
  350 =(x%-13) DIV 5+1
  360 DEF FNdistance(power%)=INT(power%*power%*polish)
  370 DEF PROCmeter
  380 PRINT TAB(0,21);"                                       "
  390 power%=0
  400 way%=1
  410 *FX 15,1
  420 REPEAT
  430 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  440 PRINT TAB(power%,21);" "
  450 COLOUR 128
  460 power%=power%+way%
  470 IF power%=0 OR power%=38 THEN way%=-way%
  480 key%=INKEY(2)
  490 UNTIL key%<>-1
  500 ENDPROC
  510 DEF PROCslide(end%,y%)
  520 LOCAL x%
  530 x%=2
  540 REPEAT
  550 PROCrow(y%)
  560 IF x%<39 THEN PROCcoin(x%,y%)
  570 PROCwait(40/(end%-x%+4))
  580 x%=x%+1
  590 UNTIL x%>end% OR x%>39
  600 ENDPROC
  610 DEF PROCwait(t%)
  620 TIME=0
  630 REPEAT UNTIL TIME>=t%
  640 ENDPROC
  650 DEF PROCboard
  660 PRINT TAB(12,1);"SHOVE HA'PENNY"
  670 FOR x%=1 TO 5
  680 PRINT TAB(10+5*x%,5);x%
  690 NEXT
  700 FOR y%=7 TO 16
  710 PROCrow(y%)
  720 NEXT
  730 ENDPROC
  740 DEF PROCrow(y%)
  750 LOCAL x%
  760 COLOUR 130
  770 PRINT TAB(2,y%);"           "
  780 FOR x%=14 TO 34 STEP 5
  790 PRINT TAB(x%,y%);"    "
  800 NEXT
  810 COLOUR 128
  820 FOR x%=13 TO 38 STEP 5
  830 PRINT TAB(x%,y%);" "
  840 NEXT
  850 ENDPROC
  860 DEF PROCcoin(x%,y%)
  870 COLOUR 130
  880 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  890 PRINT TAB(x%,y%);"O"
  900 COLOUR 128
  910 COLOUR 3
  920 ENDPROC
