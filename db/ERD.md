\[departments] 1---N \[users] N---M \[roles]

&nbsp;   |                      |

&nbsp;   |                      +---N \[leave\_requests] ---1 \[events]

&nbsp;   |

&nbsp;   +---N \[doc\_categories] 1---N \[docs] 1---N \[doc\_files]

&nbsp;                |

&nbsp;                +---(parent\_cat\_id self-reference)



\[sites] 1---N \[areas]

\[sites] 1---N \[lines]

\[sites] 1---N \[locations]

\[sites] 1---N \[equipments] N---1 \[lines]

&nbsp;                    |

&nbsp;                    +---N \[repairs] ---0..1 \[events] (FU due)

&nbsp;                    +---N \[maintenance\_items] 1---N \[maintenance\_instances] ---1 \[events]

&nbsp;                    +---N \[improvements] ---0..1 \[events] (due\_date)



\[construction\_projects] 1---N \[construction\_tasks] ---1 \[events]



\[raw\_uploads] 1---N \[raw\_rows]

(raw\_uploads -> 정규화 테이블로 ETL/Upsert)



