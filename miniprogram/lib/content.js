// Chapters, milestones, questions and ideas. Same content as app/index.html.
const CH=[{from:1,en:['First light','The first month. Get curious and learn the basics.'],zh:['初见','第一个月。保持好奇，先了解彼此的基本盘。'],gap:26},
 {from:31,en:['Getting closer','Months two and three. Go deeper, and keep a log of your dates.'],zh:['升温','第二、三个月。聊得更深一点，也把每次约会记下来。'],gap:19},
 {from:91,en:['Glow','Three months to one year. Keep it alive with check-ins and little surprises.'],zh:['热恋','三个月到一年。常常聊聊彼此的感受，偶尔给点小惊喜。'],gap:14},
 {from:366,en:['Two orbits','One to three years. Your own rituals, and room to grow side by side.'],zh:['相知','一到三年。有了属于你们的小习惯，也给彼此成长的空间。'],gap:11},
 {from:1096,en:['Deep sky','Three to five years. Bigger dreams, planned together.'],zh:['相守','三到五年。一起规划更大的梦想。'],gap:9},
 {from:1826,en:['Forever sky','Five years and beyond. Every year is worth celebrating.'],zh:['长情','五年以后。每一年都值得好好庆祝。'],gap:7}];
const MS=[
 {day:30,short:['1 mo','1个月'],name:['One month','满月'],en:['A tiny gift tied to something they said in week one','Bring their favourite drink to your next date','Write down three things you\'ve noticed about them, and read them out','A playlist of the songs from your first month'],zh:['一个小礼物，和 TA 第一周说过的某句话有关','下次约会，带上 TA 最爱喝的那杯','写下你注意到的 TA 的三个小细节，念给 TA 听','做一个歌单，放你们第一个月听过的歌']},
 {day:90,short:['3 mo','3个月'],name:['Three months','三个月'],en:['Recreate your first date','Print one photo from your first months','Plan a whole day around their favourite things','A handwritten note on why you\'re glad you met'],zh:['重现你们的第一次约会','把这几个月里最喜欢的一张合照洗出来','安排一整天，全是 TA 喜欢的事','手写一张卡片：为什么庆幸遇见你']},
 {day:365,short:['1 yr','1周年'],name:['One year','一周年'],en:['A small trip: only tell them when to be ready','A photo book of your first year','A letter to open on your next anniversary','Go back to the place you met'],zh:['一次小旅行，只告诉 TA 几点出门','把第一年做成一本相册','写一封信，约好下个周年再拆','回到你们相遇的地方']},
 {day:1095,short:['3 yr','3周年'],name:['Three years','三周年'],en:['A jar of 100 reasons','A video of friends sharing memories of you two','Book the trip you always talk about','Learn to cook their childhood dish'],zh:['一罐「喜欢你的 100 个理由」','请朋友们录一段关于你们的回忆视频','把一直挂在嘴边的那趟旅行订下来','学做 TA 小时候最爱吃的那道菜']},
 {day:1825,short:['5 yr','5周年'],name:['Five years','五周年'],en:['Renew a promise, in your own words','A time capsule to open at ten years','A small gathering with the people who matter to you both','Frame a map of every place you\'ve been together'],zh:['用你们自己的话，重新许一个约定','埋一个时间胶囊，十周年再打开','请上对你们都重要的人，办个小聚会','把一起去过的地方标在地图上，裱起来']},
 {day:2190,yearly:1,short:['5 yr+','5年+'],name:['Every year after','之后每一年'],en:['Write this year\'s letter to each other','Redo your very first date, exactly','Choose one new thing to learn together this year','Look back at your photos from each year'],zh:['今年也给彼此写一封信','一模一样地，再约一次第一次约会','今年一起学一样新东西','翻翻每一年的照片']}];
const QS=[[
 {id:'bday',en:'When is your birthday?',zh:'你的生日是哪天？',type:'date',field:'birthday'},
 {id:'home',en:'Where did you grow up?',zh:'你是在哪里长大的？'},
 {id:'work',en:'What do you do, and do you enjoy it?',zh:'你现在做什么工作？喜欢吗？'},
 {id:'close',en:'Who are the people closest to you?',zh:'你身边最亲近的人是谁？'},
 {id:'food',en:'A favourite food, and one you can\'t stand?',zh:'最爱吃什么？有什么是绝对不吃的？'},
 {id:'unwind',en:'How do you unwind after a long day?',zh:'累了一天，你会怎么放松？'},
 {id:'text',en:'Texting or calling? How often feels right?',zh:'更喜欢发消息还是打电话？多久联系一次比较舒服？'},
 {id:'weekend',en:'What does a perfect weekend look like?',zh:'你理想中的周末是什么样的？'},
 {id:'peeve',en:'Any allergies, fears or pet peeves?',zh:'有没有过敏的东西、害怕的事，或者特别受不了的点？'},
 {id:'looking',en:'What are you looking for right now?',zh:'现在的你，想要一段什么样的关系？'}
],[
 {id:'lang',en:'How do you feel most loved?',zh:'怎样做，最能让你感受到被爱？',type:'lang',field:'lang'},
 {id:'upset',en:'When you\'re upset, do you want space or company?',zh:'不开心的时候，你希望有人陪，还是想自己待一会儿？'},
 {id:'past',en:'What did past relationships teach you?',zh:'过去的感情，教会了你什么？'},
 {id:'values',en:'Which values would you never compromise on?',zh:'哪些原则是你绝对不会让步的？'},
 {id:'five',en:'Where do you see yourself in five years?',zh:'五年后，你想过上什么样的生活？'},
 {id:'money',en:'How do you think about money and saving?',zh:'你怎么看待花钱和存钱？'},
 {id:'alone',en:'How much time alone do you need?',zh:'你需要多少独处的时间？'},
 {id:'family',en:'How involved is your family in your life?',zh:'家人在你的生活里占多大分量？'},
 {id:'future',en:'Kids, pets, city or countryside?',zh:'想要孩子吗？养宠物吗？想住在大城市还是小地方？'},
 {id:'commit',en:'What does commitment mean to you?',zh:'对你来说，「认真在一起」意味着什么？'}
]];
const LANGS=['','Words of affirmation','Quality time','Receiving gifts','Acts of service','Physical touch'];
const LANGZH={'Words of affirmation':'肯定的话语','Quality time':'用心的陪伴','Receiving gifts':'收到礼物','Acts of service':'为对方做事','Physical touch':'身体的接触'};
const CATS=['Loves','Dislikes','Said','People','Wishes','Details'];
const CATZH={Loves:'喜欢',Dislikes:'雷区',Said:'TA说过',People:'重要的人',Wishes:'心愿',Details:'小细节'};
const T={
 en:{tips:[['Ask about something they mentioned last time. It means more than "what are you up to?"','Write down one small thing they told you today.','Before your next date, think of one question you\'re genuinely curious about.','Share a small, real thing from your day.','No rush to define it. Notice whether you feel relaxed and like yourself.'],['After a date, send a message about one moment you remember.','Plan the next date before this one ends.','Notice the rhythm. When both of you put in about the same, it feels easy.','Try something neither of you has done before.','Meet one of their friends, or introduce one of yours.'],['Say a specific thank-you today: "Thank you for…"','Put the phone down and really listen for ten minutes.','A hug, for no reason at all.','Send them an old photo of the two of you.','Do the small thing they asked for ages ago.']],
  topics:[['What did you want to be when you were little?','When did you last laugh until it hurt?','If tomorrow was free, how would you spend it?','How would your friends describe you?','What are you watching or listening to lately?'],['What makes you feel truly respected?','What\'s a place you\'d love to show me?','What are you proud of this year?','What\'s something people often get wrong about you?','What\'s a small thing that instantly makes your day?'],['When did you last feel really close to me?','What would you love me to do a bit more?','Where should our next trip be?','How do you picture us in five years?','What new thing haven\'t we tried together?']],
  ideas:[['Coffee, then a slow walk nearby','A small gallery or pop-up exhibit','That little restaurant everyone loves','Board game café','A comedy show or small theatre','Bookshop: pick a book for each other'],['Market stroll, then cook together','Sunset or a city view at night','A pottery or craft class','An easy bike ride or hike','A tiny live gig','A day trip somewhere new'],['Cook a dish neither of you has made','Movie night, taking turns to pick','A weekend in a city new to you both','A one-off class together','Watch the sunrise','Read the same book, a chapter a week']]},
 zh:{tips:[['问问 TA 上次提到的那件事后来怎么样了，比一句「在干嘛」走心得多。','把 TA 今天说的一件小事，记进「我们」里。','下次见面前，想一个你真心好奇的问题。','分享一件你今天遇到的小事，让 TA 看到真实的你。','不用急着确定关系，先感受一下：和 TA 在一起时，你放松吗？'],['约会结束后，发条消息说说你记住的一个瞬间。','这次约会结束前，就把下次约好。','留意你们的节奏，双方投入差不多，才会舒服。','一起做一件你们都没做过的事。','见见 TA 的朋友，或者介绍你的朋友给 TA 认识。'],['今天说一句具体的谢谢：「谢谢你昨天……」','放下手机，认真听 TA 说十分钟。','给 TA 一个没有理由的拥抱。','翻出一张你们以前的合照发给 TA。','把 TA 很久以前提过的那件小事做了吧。']],
  topics:[['你小时候想成为什么样的人？','上一次笑到肚子疼是因为什么？','如果明天不用上班，你会怎么过？','你觉得朋友们会怎么形容你？','最近在追什么剧、听什么歌？'],['什么样的事会让你觉得被尊重？','有没有一个地方，你特别想带我去？','今年有什么让你骄傲的事？','别人常常误会你的一点是什么？','什么小事能一下子让你开心起来？'],['最近一次觉得我们特别亲近是什么时候？','有什么事，你希望我多做一点？','我们下次旅行去哪儿？','你想象中五年后的我们是什么样？','有什么新鲜事是我们还没一起试过的？']],
  ideas:[['喝杯咖啡，再在附近慢慢散步','逛一个小众展览','去那家大家都说好吃的小店','桌游吧','看一场脱口秀或小剧场','去书店，给对方挑一本书'],['逛菜市场，然后一起做饭','看日落，或者去看城市夜景','一起上一节陶艺或手作课','骑车或者轻松徒步','听一场小型现场演出','去附近没去过的地方玩一天'],['一起做一道都没做过的菜','电影之夜，轮流选片','去一个都没去过的城市过周末','一起上一节体验课','早起看一次日出','共读一本书，每周聊一章']]}
};
module.exports = { CH, MS, QS, LANGS, LANGZH, CATS, CATZH, T };
