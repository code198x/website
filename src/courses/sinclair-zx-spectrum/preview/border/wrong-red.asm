; expect: red, not green
 org 32768
start:
 ld a,2
 out ($FE),a
hold:
 jr hold
 end start
