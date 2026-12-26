EXAMBOOK — SSC & Railway Store (starter)

इस प्रोजेक्ट में:
- SSC/Railway किताबों की सूची, खोज और category filter
- Cart और demo order form
- Admin dashboard: orders देखना और status बदलना
- ग्राहक चाहें तो अपना Instagram/Facebook username खुद दे सकते हैं

महत्वपूर्ण सीमा:
यह Instagram/Facebook का वास्तविक login/OAuth नहीं है। यह किसी social account का password, private messages या hidden profile data नहीं लेता। Admin को केवल वही username दिखता है जो ग्राहक खुद form में लिखता है। किसी दूसरे व्यक्ति का password लेने/देखने वाला login page न बनाएं। वास्तविक social sign-in के लिए Meta के आधिकारिक OAuth flow और उनकी app review/permissions की जरूरत होगी।

चलाने के लिए:
1. Node.js 18+ install करें.
2. इस folder में terminal खोलें और `npm install` चलाएँ.
3. `.env.example` की copy `.env` बनाकर ADMIN_USERNAME, ADMIN_PASSWORD और SESSION_SECRET बदलें.
4. `npm start` चलाएँ; फिर http://localhost:3000 खोलें.

Hosting:
- Node.js Web Service चाहिए.
- Build command: npm install
- Start command: npm start
- Host environment में ADMIN_USERNAME, ADMIN_PASSWORD (कम-से-कम 12 characters), SESSION_SECRET (कम-से-कम 32 characters) सेट करें.
- SQLite database `data/exambook.sqlite` में है। Production में persistent disk/volume अनिवार्य है, अन्यथा redeploy पर orders खो सकते हैं।
- HTTPS और privacy notice के बिना वास्तविक ग्राहकों के personal details न लें.
- `.env` या passwords GitHub पर upload न करें.
