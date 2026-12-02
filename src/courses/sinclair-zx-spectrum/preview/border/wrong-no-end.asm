; expect: END line
 org 32768
start:
 ld a,4
 out ($FE),a
hold:
 jr hold
