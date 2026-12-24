   10 MODE 1
   20 FOR n%=0 TO 5
   30 PROCshape(1+6*n%,5+2*n%)
   40 NEXT
   50 END
   60 DEF PROCshape(x%,y%)
   70 PRINT TAB(x%,y%);"<o))><"
   80 ENDPROC
