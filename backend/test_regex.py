import re
text = "[Page 0] h e l d g o a l s . B a c h e l o r ' s D e g r e e i n C o m p u t e r S c i e n c e ."
print(text)
clean = re.sub(r'\[Page\s*\d+\]', '', text)
# Remove spaces between single characters
clean = re.sub(r'(?<=[a-zA-Z])\s+(?=[a-zA-Z])', '', clean)
print(clean)
