   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 one%=0
   40 two%=0
   50 PROCboard
   60 PROCscores
   70 FOR turn%=1 TO 10
   80 IF turn% MOD 2=1 THEN player%=1 ELSE player%=2
   90 PROCshove(6+turn%)
  100 IF player%=1 THEN one%=one%+score%
  110 IF player%=2 THEN two%=two%+score%
  120 PROCscores
  130 NEXT
  140 PROCresult
  150 PRINT TAB(0,23);
  160 END
  170 DEF PROCresult
  180 PRINT TAB(0,18);
  190 IF one%=two% THEN PRINT "A draw":ENDPROC
  200 IF one%>two% THEN PRINT "Player 1 wins!" ELSE PRINT "Player 2 wins!"
  210 ENDPROC
  220 DEF PROCshove(y%)
  230 PRINT TAB(0,y%);player%
  240 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  250 PROCmeter
  260 end%=2+FNdistance(power%)
  270 PROCslide(end%,y%)
  280 score%=FNscore(end%)
  290 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         "
  300 IF score%=0 THEN PRINT TAB(0,19);"No score                       "
  310 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            "
  320 PROCwait(150)
  330 ENDPROC
  340 DEF PROCscores
  350 PRINT TAB(0,3);"Player 1: ";one%;"  "
  360 PRINT TAB(26,3);"Player 2: ";two%;"  "
  370 ENDPROC
  380 DEF FNscore(x%)
  390 IF x%>38 THEN =-5
  400 IF x%<13 THEN =0
  410 IF (x%-13) MOD 5=0 THEN =0
  420 =(x%-13) DIV 5+1
  430 DEF FNdistance(power%)=INT(power%*power%*polish)
  440 DEF PROCmeter
  450 PRINT TAB(0,21);"                                       "
  460 power%=0
  470 way%=1
  480 *FX 15,1
  490 REPEAT
  500 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  510 PRINT TAB(power%,21);" "
  520 COLOUR 128
  530 power%=power%+way%
  540 IF power%=0 OR power%=38 THEN way%=-way%
  550 key%=INKEY(2)
  560 UNTIL key%<>-1
  570 ENDPROC
  580 DEF PROCslide(end%,y%)
  590 LOCAL x%
  600 x%=2
  610 REPEAT
  620 PROCrow(y%)
  630 IF x%<39 THEN PROCcoin(x%,y%)
  640 PROCwait(40/(end%-x%+4))
  650 x%=x%+1
  660 UNTIL x%>end% OR x%>39
  670 ENDPROC
  680 DEF PROCwait(t%)
  690 TIME=0
  700 REPEAT UNTIL TIME>=t%
  710 ENDPROC
  720 DEF PROCboard
  730 PRINT TAB(12,1);"SHOVE HA'PENNY"
  740 FOR x%=1 TO 5
  750 PRINT TAB(10+5*x%,5);x%
  760 NEXT
  770 FOR y%=7 TO 16
  780 PROCrow(y%)
  790 NEXT
  800 ENDPROC
  810 DEF PROCrow(y%)
  820 LOCAL x%
  830 COLOUR 130
  840 PRINT TAB(2,y%);"           "
  850 FOR x%=14 TO 34 STEP 5
  860 PRINT TAB(x%,y%);"    "
  870 NEXT
  880 COLOUR 128
  890 FOR x%=13 TO 38 STEP 5
  900 PRINT TAB(x%,y%);" "
  910 NEXT
  920 ENDPROC
  930 DEF PROCcoin(x%,y%)
  940 COLOUR 130
  950 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  960 PRINT TAB(x%,y%);"O"
  970 COLOUR 128
  980 COLOUR 3
  990 ENDPROC
