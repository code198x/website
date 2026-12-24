    1 REM expect: only ten rows
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 player%=1
   40 total%=0
   50 coins%=0
   60 PROCboard
   70 PROCscores
   80 REPEAT
   90 PROCshove(7+coins%)
  100 coins%=coins%+1
  110 total%=total%+score%
  120 PROCscores
  130 UNTIL total%>=15
  140 PRINT TAB(0,19);"Done in ";coins%;" coins            "
  150 PRINT TAB(0,23);
  160 END
  170 DEF PROCshove(y%)
  180 PRINT TAB(0,y%);player%
  190 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  200 PROCmeter
  210 end%=2+FNdistance(power%)
  220 PROCslide(end%,y%)
  230 score%=FNscore(end%)
  240 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         ":SOUND 1,-12,100+score%*8,6
  250 IF score%=0 THEN PRINT TAB(0,19);"No score                       ":SOUND 1,-12,20,6
  260 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            ":SOUND 0,-12,5,10
  270 PROCwait(150)
  280 ENDPROC
  290 DEF PROCscores
  300 PRINT TAB(0,3);"Total: ";total%;"  "
  310 PRINT TAB(26,3);"Coins: ";coins%;"  "
  320 ENDPROC
  330 DEF FNscore(x%)
  340 IF x%>38 THEN =-5
  350 IF x%<13 THEN =0
  360 IF (x%-13) MOD 5=0 THEN =0
  370 =(x%-13) DIV 5+1
  380 DEF FNdistance(power%)=INT(power%*power%*polish)
  390 DEF PROCmeter
  400 PRINT TAB(0,21);"                                       "
  410 power%=0
  420 way%=1
  430 *FX 15,1
  440 REPEAT
  450 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  460 PRINT TAB(power%,21);" "
  470 COLOUR 128
  480 power%=power%+way%
  490 IF power%=0 OR power%=38 THEN way%=-way%
  500 key%=INKEY(2)
  510 UNTIL key%<>-1
  520 ENDPROC
  530 DEF PROCslide(end%,y%)
  540 LOCAL x%
  550 x%=2
  560 REPEAT
  570 PROCrow(y%)
  580 IF x%<39 THEN PROCcoin(x%,y%)
  590 PROCwait(40/(end%-x%+4))
  600 x%=x%+1
  610 UNTIL x%>end% OR x%>39
  620 ENDPROC
  630 DEF PROCwait(t%)
  640 TIME=0
  650 REPEAT UNTIL TIME>=t%
  660 ENDPROC
  670 DEF PROCboard
  680 PRINT TAB(12,1);"SHOVE HA'PENNY"
  690 FOR x%=1 TO 5
  700 PRINT TAB(10+5*x%,5);x%
  710 NEXT
  720 FOR y%=7 TO 16
  730 PROCrow(y%)
  740 NEXT
  750 ENDPROC
  760 DEF PROCrow(y%)
  770 LOCAL x%
  780 COLOUR 130
  790 PRINT TAB(2,y%);"           "
  800 FOR x%=14 TO 34 STEP 5
  810 PRINT TAB(x%,y%);"    "
  820 NEXT
  830 COLOUR 128
  840 FOR x%=13 TO 38 STEP 5
  850 PRINT TAB(x%,y%);" "
  860 NEXT
  870 ENDPROC
  880 DEF PROCcoin(x%,y%)
  890 COLOUR 130
  900 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  910 PRINT TAB(x%,y%);"O"
  920 COLOUR 128
  930 COLOUR 3
  940 ENDPROC
