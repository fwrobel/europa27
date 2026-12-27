'use strict';

let T; // dados da viagem, preenchidos depois de desbloquear
const NOTES_KEY = 'europa27-notas-v1';
const SIM_KEY = 'europa27-simular-dia';
const KEY_KEY = 'europa27-chave-v1';
const LANG_KEY = 'europa27-idioma';
const THEME_KEY = 'europa27-tema';
function applyTheme(th) {
  const neon = th === 'neon';
  if (neon) document.documentElement.dataset.theme = 'neon'; else delete document.documentElement.dataset.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', neon ? '#12061f' : '#16324f');
}
applyTheme(localStorage.getItem(THEME_KEY));
const DOCS_CACHE = 'europa27-docs';
let KEY = null; // chave AES, guardada depois de desbloquear (para abrir os PDFs)

/* =========================================================
   Idioma: português (padrão) ou inglês
   t(texto)  -> textos da interface
   d(texto)  -> textos que vêm da planilha (traduções em T.en)
   ========================================================= */
let LANG = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'pt';

const UI_EN = {
  // navegação
  'Hoje': 'Today', 'Roteiro': 'Itinerary', 'Reservas': 'Bookings', 'Notas': 'Notes', 'Mais': 'More',
  'Voltar': 'Back',
  // geral
  'a preencher': 'to be filled in', 'horário a preencher': 'time to be filled in', '(nome a preencher)': '(name to be filled in)',
  'Copiado — cole onde quiser': 'Copied — paste it anywhere',
  '{n} noite': '{n} night', '{n} noites': '{n} nights',
  '+{h}h em relação a Curitiba': '+{h}h vs. Curitiba',
  'Libra (GBP)': 'Pound (GBP)', 'Euro (EUR)': 'Euro (EUR)', 'Franco suíço (CHF)': 'Swiss franc (CHF)',
  // cartões
  'Hospedagem em {c}': 'Stay in {c}', 'Check-in': 'Check-in', 'Check-out': 'Check-out',
  'a partir das {h}': 'from {h}', 'até {h}': 'until {h}', 'Endereço': 'Address', 'Reserva': 'Booking',
  'Cancelamento grátis': 'Free cancellation', 'até {d}': 'until {d}', 'Valor': 'Price',
  '📍 Abrir no mapa': '📍 Open in maps', 'Transporte': 'Transport', 'Saída': 'Departure', 'De': 'From', 'Para': 'To',
  'Chegada': 'Arrival', 'Companhia': 'Carrier', '📍 Local de embarque': '📍 Departure point',
  'horário livre': 'flexible time', '📍 Como chegar': '📍 Directions',
  'Dia {n} de {t}': 'Day {n} of {t}', 'Deslocamento': 'Getting there', '🧳 Saída de {c}': '🧳 Leaving {c}',
  'Check-in hoje': 'Check-in today', 'Onde vocês dormem': "Where you're sleeping", 'Programação': 'Plan for the day',
  'Nenhuma atividade planejada para este dia.': 'No activities planned for this day.',
  'Minhas notas do dia': 'My notes for the day',
  'Anote o que quiser sobre este dia… (fica só neste celular)': 'Write anything about this day… (stays on this phone only)',
  'Salvando…': 'Saving…', 'Salvo ✓': 'Saved ✓',
  // copiloto
  'O copiloto de quatro patas diz': 'The four-legged co-pilot says', 'Dica do dia do copiloto': "Co-pilot's tip of the day",
  'Desenho de vocês dois com o beagle': 'Drawing of the two of you with the beagle',
  'Último dia… já estou com saudade da viagem. Boa volta pra casa! 🏡': 'Last day… I already miss this trip. Safe travels home! 🏡',
  'Hoje é dia de {tipo}: {trecho}. Passaporte à mão e lanchinho na mochila! 🎒': "Today is {tipo} day: {trecho}. Passport handy and snacks in the backpack! 🎒",
  'Dia {n} em {c}! Primeira parada: {a}. Sapato confortável, hein? 👟': 'Day {n} in {c}! First stop: {a}. Comfy shoes, okay? 👟',
  'Dia {n} em {c}. Dia livre: explorem sem pressa e me contem tudo nas notas! 📝': 'Day {n} in {c}. Free day: explore at your own pace and tell me everything in the notes! 📝',
  'Faltam {n} dias e eu já estou contando junto com vocês! 🐶': "{n} days to go and I'm counting down with you! 🐶",
  'Que viagem! Agora é hora de relembrar tudo no diário. Eu quero ouvir cada história! 🐶': 'What a trip! Time to relive it all in the journal. I want to hear every story! 🐶',
  'Faltam {n} dias · {m}': '{n} days to go · {m}',
  // hoje
  'Prévia: mostrando o app como se hoje fosse {d}.': 'Preview: showing the app as if today were {d}.',
  'Alterar em Mais': 'Change in More', 'Faltam': 'Countdown', 'dia para a viagem': 'day to go', 'dias para a viagem': 'days to go',
  '{n} dias': '{n} days', '{n} cidades': '{n} cities', 'Primeiro dia': 'First day', 'Dia {n}': 'Day {n}',
  'Ver deslocamento e detalhes': 'See travel and details', 'Antes de viajar': 'Before the trip',
  '{n} tarefa pendente': '{n} pending task', '{n} tarefas pendentes': '{n} pending tasks', 'Próxima: {t}': 'Next: {t}',
  'Viagem concluída': 'Trip complete', 'Bem-vindos de volta!': 'Welcome back!', 'Ver o diário da viagem': 'See the trip journal',
  // roteiro
  'Em trânsito': 'In transit', '{n} atividade': '{n} activity', '{n} atividades': '{n} activities', 'Dia livre': 'Free day',
  ' · hoje': ' · today',
  // reservas
  '🏨 Hospedagens': '🏨 Stays', '🚆 Transportes': '🚆 Transport',
  '{n} informação ainda falta na planilha (nomes, endereços, horários ou códigos).': '{n} detail is still missing from the spreadsheet (names, addresses, times or codes).',
  '{n} informações ainda faltam na planilha (nomes, endereços, horários ou códigos).': '{n} details are still missing from the spreadsheet (names, addresses, times or codes).',
  // notas
  '＋ Nova nota': '＋ New note', '⇪ Exportar tudo': '⇪ Export all',
  'As notas ficam guardadas só neste celular. Use “Exportar tudo” de vez em quando para ter uma cópia.': 'Notes are stored on this phone only. Use “Export all” now and then to keep a copy.',
  'Notas gerais': 'General notes', 'Editar': 'Edit', 'Compartilhar': 'Share', 'Nenhuma nota ainda.': 'No notes yet.',
  'Diário (notas por dia)': 'Journal (notes by day)',
  'Abra um dia no Roteiro para escrever a nota daquele dia.': 'Open a day in the Itinerary to write a note for that day.',
  'Notas — Europa 2027': 'Notes — Europe 2027', 'Nota — Europa 2027': 'Note — Europe 2027',
  'Nova nota': 'New note', 'Editar nota': 'Edit note', 'Escreva sua nota…': 'Write your note…', 'Salvar': 'Save', 'Apagar': 'Delete',
  'Nota salva': 'Note saved', 'Nota apagada': 'Note deleted', 'Apagar esta nota? Não dá para desfazer.': "Delete this note? This can't be undone.",
  'Europa 2027 — minhas notas': 'Europe 2027 — my notes', 'Exportado em {d}': 'Exported on {d}', 'NOTAS GERAIS': 'GENERAL NOTES',
  '(nenhuma)': '(none)', 'DIÁRIO': 'JOURNAL',
  // mais
  'Equipe Europa 27': 'Team Europe 27', '2 viajantes + 1 copiloto de quatro patas': '2 travelers + 1 four-legged co-pilot',
  'Idioma': 'Language',
  'Orçamento': 'Budget', 'Planejado por categoria e por cidade, câmbio': 'Planned by category and city, exchange rates',
  'Checklist': 'Checklist', 'Tarefas antes da viagem': 'Tasks before the trip',
  'Informações úteis': 'Useful info', 'Emergência, fuso horário, tomadas': 'Emergency, time zones, plugs',
  'Documentos': 'Documents', 'Passagens, ingressos e seguro': 'Tickets, passes and insurance',
  'Prévia': 'Preview', 'Ver a tela “Hoje” como se fosse um dia da viagem:': 'See the “Today” screen as if it were a trip day:',
  'Data real ({d})': 'Real date ({d})', 'Antes da viagem': 'Before the trip',
  'Dados da planilha “{p}”': 'Data from the spreadsheet “{p}”', 'atualizados em {d}': 'updated on {d}',
  '🔒 Esquecer senha neste celular': '🔒 Forget password on this phone',
  'Esquecer a senha neste celular? Vai ser preciso digitá-la de novo (com internet ou não). As notas não são apagadas.': "Forget the password on this phone? You'll need to type it again (online or offline). Your notes won't be deleted.",
  // orçamento
  'Total planejado': 'Total planned', 'Meta {v}': 'Goal {v}', '{v} acima': '{v} over', '{v} abaixo': '{v} under',
  'Por pessoa': 'Per person', 'Por dia de viagem': 'Per trip day', 'Por categoria': 'By category', 'Por cidade': 'By city',
  'Cidade': 'City', 'Comida/dia*': 'Food/day*', 'Total': 'Total',
  '* alimentação por pessoa por dia. Os totais por cidade não incluem passagens nem os extras abaixo.': '* food per person per day. City totals exclude tickets and the extras below.',
  'Extras da viagem': 'Trip extras', 'Câmbio usado no planejamento': 'Exchange rates used for planning',
  'Moeda': 'Currency', 'Cotação': 'Rate', 'Com IOF/spread': 'With IOF/spread',
  'Cotações de referência da planilha, não são em tempo real.': 'Reference rates from the spreadsheet, not live.',
  // checklist
  'Pendentes ({n})': 'Pending ({n})', 'Feitas ({n})': 'Done ({n})', 'Tudo feito! 🎉': 'All done! 🎉',
  // úteis
  'Emergência': 'Emergency',
  'Emergência geral (Europa toda, inclusive Reino Unido)': 'General emergency (all of Europe, including the UK)',
  'Reino Unido — emergência': 'UK — emergency', 'França — polícia': 'France — police', 'França — ambulância (SAMU)': 'France — ambulance (SAMU)',
  'Suíça — polícia': 'Switzerland — police', 'Suíça — ambulância': 'Switzerland — ambulance',
  'Na dúvida, ligue 112: funciona em todos os países do roteiro, mesmo de celular estrangeiro.': 'When in doubt, call 112: it works in every country on the trip, even from a foreign phone.',
  'Fuso horário (em relação a Curitiba)': 'Time zone (vs. Curitiba)', 'Londres · 18–23 mar': 'London · Mar 18–23',
  'Amsterdã, Paris, Suíça · até 27 mar': 'Amsterdam, Paris, Switzerland · until Mar 27',
  'A partir de 28 mar (horário de verão europeu)': 'From Mar 28 (European summer time)',
  'Na madrugada de 28/03 os relógios na Europa adiantam 1 hora — vocês estarão em Paris. O celular ajusta sozinho.': 'In the early hours of March 28, clocks in Europe go forward 1 hour — you will be in Paris. Your phone adjusts automatically.',
  'Tomadas': 'Plugs', 'Reino Unido': 'United Kingdom', 'tipo G (3 pinos retangulares)': 'type G (3 rectangular pins)',
  'Holanda e França': 'Netherlands and France', 'tipos C, E, F': 'types C, E, F', 'Suíça': 'Switzerland', 'tipo J': 'type J',
  'A tomada suíça (J) aceita plugue tipo C (2 pinos finos), mas não os plugues grossos E/F. Leve adaptador.': 'Swiss sockets (J) take type C plugs (2 thin pins), but not the thick E/F plugs. Bring an adapter.',
  'Moedas': 'Currencies', 'Seguro viagem e contatos': 'Travel insurance and contacts',
  'A preencher: seguradora, nº da apólice e telefone de assistência 24h; consulados do Brasil nas cidades do roteiro.': 'To be filled in: insurer, policy number and 24h assistance phone; Brazilian consulates in the cities on the trip.',
  // documentos
  '📄 PDF': '📄 PDF', 'Entrada no Reino Unido (ETA)': 'UK entry (ETA)',
  'nº {r}': 'no. {r}', 'válido até {d}': 'valid until {d}', 'passaporte final {p}': 'passport ending {p}',
  'Não precisa imprimir: basta o passaporte cadastrado.': 'No need to print it: the registered passport is enough.',
  'Reservas, passagens e ETA': 'Bookings, tickets and ETA', 'Conexões': 'Flights', 'Bilhetes': 'Ticket numbers', 'E-mail do check-in': 'Check-in e-mail',
  'operado por {x}': 'operated by {x}', 'assento no check-in': 'seat at check-in', 'Comprovante {n}': 'Receipt {n}',
  '⇪ Compartilhar / salvar': '⇪ Share / save', 'Abrindo…': 'Opening…', 'Reserva (PDF)': 'Booking (PDF)', 'Abrindo o PDF…': 'Opening the PDF…',
  'Não foi possível abrir o PDF.': "Couldn't open the PDF.",
  'Abra o app uma vez com internet para baixar este PDF.': 'Open the app once with internet to download this PDF.',
  '⇪ Compartilhar / salvar PDF': '⇪ Share / save PDF', 'Hospedagens': 'Stays', 'Transportes': 'Transport',
  'Disponíveis sem internet neste celular.': 'Available offline on this phone.',
  'Baixando para uso sem internet…': 'Downloading for offline use…',
  '{n} página': '{n} page', '{n} páginas': '{n} pages',
  'Ainda não há documentos.': 'No documents yet.',
  'Perto da viagem, os PDFs e QR codes de passagens, ingressos e seguro entram aqui e ficam disponíveis sem internet.': 'Closer to the trip, the PDFs and QR codes for tickets, passes and insurance will go here and work offline.',
  // senha
  'Acesso protegido': 'Protected access', 'Digite a senha da viagem. Ela é pedida só uma vez neste celular.': "Enter the trip password. You'll only be asked once on this phone.",
  'Senha': 'Password', 'Entrar': 'Enter', 'Verificando…': 'Checking…', 'Senha incorreta.': 'Wrong password.',
  'Dados da viagem não encontrados.': 'Trip data not found.',
  // animações
  'Pular': 'Skip', 'Boa viagem!': 'Have a great trip!', 'Vamos lá!': "Let's go!",
  'Hoje começa a Europa 2027! Passaporte na mão e coração cheio. 🐾': 'Europe 2027 starts today! Passport in hand and heart full. 🐾',
  'Bem-vindos a {c}!': 'Welcome to {c}!', 'Primeiro dia em {c}. Aproveitem cada minuto!': 'First day in {c}. Enjoy every minute!',
  'Feliz Natal!': 'Merry Christmas!', 'No próximo Natal vocês já vão ter histórias da Europa pra contar. 🎁': 'By next Christmas you will have stories from Europe to tell. 🎁',
  'Último dia do ano!': 'Last day of the year!', 'O próximo ano é o da Europa. Que venha 2027! ✨': 'Next year is the Europe year. Bring on 2027! ✨',
  'Feliz Ano Novo!': 'Happy New Year!', '2027 chegou: o ano da Europa começou! ✨': '2027 is here: the Europe year has begun! ✨',
  'Amanhã é o grande dia!': 'Tomorrow is the big day!', 'Faltam {n} dias!': '{n} days to go!',
  'Malas prontas? Passaportes na bolsa? Amanhã tem Europa! ✈️': 'Bags packed? Passports handy? Europe is tomorrow! ✈️',
  'A contagem regressiva está andando. Europa logo ali! 🌍': 'The countdown is moving. Europe is just around the corner! 🌍',
  'Feliz Páscoa em {c}!': 'Happy Easter in {c}!', 'Hoje vale procurar ovo de chocolate pela cidade! 🍫': 'A good day to hunt for chocolate eggs around town! 🍫',
  'Que viagem! Agora é hora de matar a saudade de casa… e do copiloto. 🐶': 'What a trip! Time to enjoy home again… and the copilot. 🐶',
  'Ver passaporte': 'See passport', 'Passaporte': 'Passport', 'Passaporte de carimbos': 'Stamp passport',
  'Os carimbos de cada cidade da viagem': 'A stamp for every city on the trip', 'PASSAPORTE DE VIAGEM': 'TRAVEL PASSPORT',
  'Titulares': 'Holders', 'Copiloto': 'Copilot', 'Validade': 'Valid', 'Carimbos': 'Stamps', 'Embarque': 'Departure',
  'De volta pra casa': 'Back home', 'em {n} dias': 'in {n} days', 'amanhã': 'tomorrow', 'Viajantes': 'Travelers',
  'Os carimbos aparecem sozinhos no dia em que vocês chegam em cada cidade.': 'Stamps appear on their own on the day you arrive in each city.',
  'Decolagem em {n} dias': 'Takeoff in {n} days', 'Som e efeitos': 'Sound & effects', 'Som ligado': 'Sound on', 'Som desligado': 'Sound off',
  'Toque para ouvir os sons da viagem:': 'Tap to hear the trip sounds:', 'Ativar som': 'Turn on sound',
  'Os sons são criados pelo próprio app, sem internet.': 'All sounds are made by the app itself, offline.',
  'Você achou o segredo do copiloto! 🐾': "You found the copilot's secret! 🐾", 'Fogos': 'Fireworks', 'Natal': 'Christmas',
  'Dica: toque 5 vezes rápido no desenho do copiloto. 🤫': 'Tip: tap the copilot drawing 5 times fast. 🤫',
  'Balão viajante': 'Travelling balloon', 'Estrela cadente': 'Shooting star', 'Pombo turista': 'Tourist pigeon', 'Avião de papel': 'Paper plane',
  'Arco-íris': 'Rainbow', 'Patinho do canal': 'Canal duckling', 'Trevo de quatro folhas': 'Four-leaf clover', 'OVNI europeu': 'European UFO',
  'aparece de dia': 'shows up by day', 'só à noite': 'only at night', 'anda por aí': 'wanders around', 'traz um bilhete': 'brings a note',
  'depois da chuva': 'after the rain', 'gosta de água': 'likes water', 'muito raro': 'very rare', 'raríssimo': 'extremely rare',
  'Achados da viagem': 'Trip finds', 'Novo no álbum!': 'New in the album!', 'Pegou!': 'Got it!',
  'Fiquem de olho na tela Hoje: de vez em quando alguma coisa passa voando, andando ou nadando. Toquem para pegar!': 'Keep an eye on the Today screen: now and then something flies, walks or swims by. Tap to catch it!',
  'Bilhete do avião de papel': 'Note from the paper plane', 'Legal!': 'Cool!', 'Você sabia?': 'Did you know?',
  'Zzz… cochilando. Toque em mim para me acordar 💤': 'Zzz… napping. Tap me to wake me up 💤', 'Ah! Cochilei… 🥱': 'Oh! I dozed off… 🥱',
  'toque no balão para curiosidades': 'tap the bubble for fun facts',
  'até a decolagem': 'until takeoff', 'Ao vivo': 'Live', 'Próxima partida': 'Next departure', 'Em viagem': 'On the way', 'Chegaram!': 'You made it!',
  'Partida em': 'Departs in', 'Sai às {h} de {c}': 'Leaves {c} at {h}', 'Chegada às {h} em {c} (hora local)': 'Arrives in {c} at {h} (local time)',
  'Faltam {t}': '{t} to go', 'Agora: {v} {a} → {b}': 'Now: {v} {a} → {b}', 'Conexão em {c} · próximo voo {v} às {h}': 'Layover in {c} · next flight {v} at {h}',
  'Agora em {c}: {h}': 'Now in {c}: {h}', 'Bem-vindos a {c}! Hora local: {h}': 'Welcome to {c}! Local time: {h}',
  'Voo internacional: cheguem ao aeroporto 3 h antes. Passaportes e ETA à mão! 🛂': 'International flight: get to the airport 3 h early. Passports and ETA handy! 🛂',
  'Psiu…': 'Psst…', 'Algo está prestes a decolar.': 'Something is about to take off.',
  'Aumente o volume, coloque o fone se quiser,': 'Turn up the volume, put on headphones if you like,', 'e toque para começar.': 'and tap to begin.',
  'Agora': 'Now', 'Bom dia': 'Good morning', 'Boa tarde': 'Good afternoon', 'Boa noite': 'Good evening',
  'Hora de descansar': 'Time to rest', 'Amanhã tem mais Europa!': 'More Europe tomorrow!',
  'Check-out até {h}': 'Check-out by {h}', 'faltam {t}': '{t} left', 'em {t}': 'in {t}',
  'Hoje tem trem: {r}': 'Train today: {r}', 'Confiram o horário no bilhete.': 'Check the time on the ticket.', '🎫 Ver bilhetes': '🎫 See tickets',
  'até {h} · faltam {t}': 'until {h} · {t} left', 'Check-in a partir das {h}': 'Check-in from {h}', 'Check-in liberado ✅': 'Check-in open ✅',
  '📍 Ir para o hotel': '📍 Go to the hotel', 'Próximo: {a}': 'Next: {a}', 'às {h} · em {t}': 'at {h} · in {t}', '🎟️ precisa de reserva': '🎟️ booking needed',
  'Programação de hoje concluída!': "Today's plan is done!", 'Aproveitem a noite ✨': 'Enjoy the evening ✨', 'Dia livre': 'Free day',
  'Explorem sem pressa e anotem as descobertas.': 'Explore slowly and note your discoveries.',
  'Amanhã: check-out até {h}': 'Tomorrow: check-out by {h}', 'Deixem as malas quase prontas hoje à noite.': 'Get the bags almost ready tonight.',
  'Amanhã: voo às {h}': 'Tomorrow: flight at {h}', 'Despertador cedo ⏰ e cheguem 3 h antes.': 'Early alarm ⏰ and get there 3 h early.',
  'Amanhã: trem {r}': 'Tomorrow: train {r}', 'Amanhã começa às {h}': 'Tomorrow starts at {h}',
  'Conversor de moeda': 'Currency converter', 'Fechar': 'Close', 'Inverter': 'Swap', 'por pessoa': 'per person',
  'Cotação do momento, guardada para usar sem internet': 'Live rate, saved for offline use', 'Atualizar cotação': 'Refresh rate',
  'Buscando a cotação do momento…': 'Getting the live rate…',
  'Ainda sem a cotação do momento: valor aproximado da planilha. Abra com internet para atualizar.': 'No live rate yet: approximate spreadsheet value. Open with internet to update.',
  'Sem internet: usando a última cotação salva.': 'Offline: using the last saved rate.',
  'Cotação de {d} ({s}), atualizada em {a} às {h}.': 'Rate of {d} ({s}), updated on {a} at {h}.', '({n} dias atrás)': '({n} days ago)',
  'Relógios': 'Clocks', 'Aqui': 'Here', 'Em casa': 'Home', 'Lá': 'There', 'ontem': 'yesterday',
  'madrugada': 'small hours', 'manhã': 'morning', 'tarde': 'afternoon', 'noite': 'night', '{n} h de diferença': '{n} h apart',
  'Sem um bom horário para ligar nas próximas horas.': 'No good time to call in the next hours.',
  'Bom momento para ligar!': 'Good time to call!', 'até {h} (aí)': 'until {h} (your time)', 'em {c}: {h}': 'in {c}: {h}',
  'Melhor hora para ligar': 'Best time to call', '(aí)': '(your time)', '{a}–{b} em {c}': '{a}–{b} in {c}',
  'Tema': 'Theme', 'Clássico': 'Classic', 'O tema fica salvo só neste celular. O Clássico é o padrão.': 'The theme is saved on this phone only. Classic is the default.',
  'Lugares': 'Seats', 'carro {c}, assento {a}': 'coach {c}, seat {a}', 'cheguem até {h}': 'be there by {h}',
  'Trem às {h}: {r}': 'Train at {h}: {r}', 'Em viagem: {r}': 'On the way: {r}', 'chegada às {h} (hora local)': 'arrives {h} (local time)',
  'Amanhã: trem às {h}': 'Tomorrow: train at {h}',
  'troca de trem em {c} às {h}': 'change trains in {c} at {h}',
  'Começar': 'Begin', 'preparando a música…': 'getting the music ready…', 'sem som': 'no sound', 'pular abertura': 'skip intro', 'o copiloto': 'the copilot',
  'Falta {n} dia': '{n} day to go', 'Faltam {n} dias': '{n} days to go', 'Dia {n} de {total}': 'Day {n} of {total}',
  'Que viagem! ❤️': 'What a trip! ❤️', 'Boa viagem': 'Bon voyage', 'Aproveitem!': 'Enjoy!', 'Até a próxima!': 'Until next time!',
  'Sacuda o celular e veja o que acontece. 📳': 'Shake your phone and see what happens. 📳', '📳 Ativar “sacudir” no iPhone': '📳 Turn on “shake” on iPhone',
};

function t(s, vars) {
  let out = (LANG === 'en' && UI_EN[s]) || s;
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return out;
}
function d(s) {
  if (!s || LANG !== 'en') return s;
  return (T && T.en && T.en[s]) || UI_EN[s] || s;
}
const plural = (n, one, many) => t(n === 1 ? one : many, { n });

function setLang(lang) {
  LANG = lang === 'en' ? 'en' : 'pt';
  localStorage.setItem(LANG_KEY, LANG);
  applyChrome();
}
function applyChrome() {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR';
  document.querySelectorAll('.tabbar a').forEach((a) => {
    const label = { hoje: 'Hoje', roteiro: 'Roteiro', reservas: 'Reservas', notas: 'Notas', mais: 'Mais' }[a.dataset.tab];
    a.querySelector('span').textContent = t(label);
  });
  $('#back').setAttribute('aria-label', t('Voltar'));
  document.querySelectorAll('[data-flag]').forEach((b) => {
    b.classList.toggle('active', b.dataset.flag === LANG);
    b.setAttribute('aria-pressed', String(b.dataset.flag === LANG));
  });
}
/* O que redesenhar quando o idioma muda: a tela de senha ou a tela atual do app. */
let onLangChange = () => {};
function changeLang(lang) {
  if (lang === LANG) return;
  setLang(lang);
  onLangChange();
}
const langSwitch = () => `
  <nav class="seg lang">
    <a href="#" data-lang="pt" class="${LANG === 'pt' ? 'active' : ''}">🇧🇷 Português</a>
    <a href="#" data-lang="en" class="${LANG === 'en' ? 'active' : ''}">🇬🇧 English</a>
  </nav>`;
function bindLangSwitch() {
  document.querySelectorAll('#view [data-lang]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    changeLang(a.dataset.lang);
  }));
}

/* =========================================================
   Utilidades
   ========================================================= */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MES = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const SEMANA = {
  pt: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
const locale = () => (LANG === 'en' ? 'en-US' : 'pt-BR');

const toDate = (iso) => { const [y, m, dd] = iso.split('-').map(Number); return new Date(y, m - 1, dd); };
const isoOf = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const weekday = (iso) => SEMANA[LANG][toDate(iso).getDay()];
const fmtDay = (iso) => {
  const x = toDate(iso);
  return LANG === 'en' ? `${MES.en[x.getMonth()]} ${x.getDate()}` : `${x.getDate()} ${MES.pt[x.getMonth()]}`;
};
const fmtDayWeek = (iso) => `${weekday(iso)}, ${fmtDay(iso)}`;
const brl = (v) => v == null ? '—' :
  v.toLocaleString(locale(), { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const rate = (v) => 'R$ ' + v.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mapsUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const fill = (v, label = 'a preencher') => v ? esc(d(v)) : `<span class="missing">${t(label)}</span>`;

function todayISO() {
  const q = new URLSearchParams(location.search).get('hoje');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  const sim = sessionStorage.getItem(SIM_KEY);
  if (sim) return sim;
  return isoOf(new Date());
}

const STATUS_CLASS = {
  'Pago': 'ok', 'Comprado': 'ok', 'Feito': 'ok',
  'Reservado': 'info', 'Em andamento': 'info',
  'Pesquisando': 'warn', 'Pendente': 'warn', 'A fazer': 'warn',
  'Cancelado': 'bad',
};
const badge = (s) => s ? `<span class="badge ${STATUS_CLASS[s] || 'neutral'}">${esc(d(s))}</span>` : '';

const CITY = {
  pt: { Amsterdam: 'Amsterdã', Amsterda: 'Amsterdã' },
  en: { Londres: 'London', Zurique: 'Zurich', 'Amsterdã': 'Amsterdam', Amsterda: 'Amsterdam' },
};
const cityName = (c) => CITY[LANG][c] || c;
const route = (s) => s.split('→').map((p) => cityName(p.trim())).join(' → ');

/* Fuso em relação a Curitiba (UTC−3). Horário de verão europeu começa em 28/03/2027. */
function timezoneLabel(dateISO, country) {
  if (!country) return '';
  const summer = dateISO >= '2027-03-28';
  const h = country === 'Reino Unido' ? (summer ? 4 : 3) : (summer ? 5 : 4);
  return t('+{h}h em relação a Curitiba', { h });
}
const currencyName = (m) => t(m === 'GBP' ? 'Libra (GBP)' : m === 'CHF' ? 'Franco suíço (CHF)' : 'Euro (EUR)');

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2200);
}

/* =========================================================
   Notas (ficam só neste aparelho)
   ========================================================= */
function loadNotes() {
  try {
    const n = JSON.parse(localStorage.getItem(NOTES_KEY));
    if (n && Array.isArray(n.gerais) && n.dias) return n;
  } catch (_) { /* ignora */ }
  return { gerais: [], dias: {} };
}
function saveNotes(n) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(n));
}
const dayNote = (iso) => loadNotes().dias[iso] || '';

function exportText() {
  const n = loadNotes();
  const lines = [t('Europa 2027 — minhas notas'), t('Exportado em {d}', { d: new Date().toLocaleString(locale()) }), ''];
  lines.push(t('NOTAS GERAIS'));
  if (!n.gerais.length) lines.push(t('(nenhuma)'));
  [...n.gerais].sort((a, b) => a.criada.localeCompare(b.criada)).forEach((g) => {
    lines.push('', `• ${new Date(g.criada).toLocaleDateString(locale())}`, g.texto);
  });
  lines.push('', '', t('DIÁRIO'));
  const days = T.dias.filter((x) => (n.dias[x.data] || '').trim());
  if (!days.length) lines.push(t('(nenhuma)'));
  days.forEach((x) => {
    lines.push('', `${t('Dia {n}', { n: x.n })} · ${fmtDayWeek(x.data)} · ${route(x.titulo)}`, n.dias[x.data].trim());
  });
  return lines.join('\n');
}

async function shareText(title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(t('Copiado — cole onde quiser'));
  } catch (_) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'notas-europa-2027.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  }
}

/* =========================================================
   Componentes
   ========================================================= */
const docLabel = (doc) => {
  if (!doc.rotulo) return 'PDF';
  const m = doc.rotulo.match(/^Comprovante (\d+)$/);
  return m ? t('Comprovante {n}', { n: m[1] }) : doc.rotulo.split(' · ').map((x) => d(x)).join(' · ');
};
const pdfLinks = (list) => (list || []).map((doc) =>
  `<a class="doclink" href="#/doc/${doc.id}">📄 ${esc(docLabel(doc))}</a>`).join(' ');
const bookingCell = (code, list) => (list && list.length)
  ? `${code ? esc(code) + ' · ' : ''}${pdfLinks(list)}` : fill(code);

function stayCard(s, opts = {}) {
  const name = s.hotel || t('Hospedagem em {c}', { c: cityName(s.cidade) });
  // Com coordenada GPS na planilha, o mapa vai direto ao ponto; senão, busca pelo nome/endereço.
  const addrQuery = s.gps ? `${s.gps[0]},${s.gps[1]}` : [s.hotel, s.endereco, cityName(s.cidade)].filter(Boolean).join(', ');
  const kicker = opts.kicker || `🏨 ${cityName(s.cidade)} · ${plural(s.noites, '{n} noite', '{n} noites')}`;
  return `
  <article class="card">
    <div class="kicker"><span>${kicker}</span>${badge(s.status)}</div>
    <h3>${s.hotel ? esc(name) : `${esc(name)} <span class="missing small">${t('(nome a preencher)')}</span>`}</h3>
    <dl class="facts">
      <dt>${t('Check-in')}</dt><dd>${fmtDayWeek(s.chegada)}${s.checkin ? ` · ${t('a partir das {h}', { h: s.checkin })}` : ''}</dd>
      <dt>${t('Check-out')}</dt><dd>${fmtDayWeek(s.saida)}${s.checkout ? ` · ${t('até {h}', { h: s.checkout })}` : ''}</dd>
      <dt>${t('Endereço')}</dt><dd>${fill(s.endereco)}</dd>
      <dt>${t('Reserva')}</dt><dd>${bookingCell(s.codigo, s.pdfs)}</dd>
      ${s.cancelamento ? `<dt>${t('Cancelamento grátis')}</dt><dd>${t('até {d}', { d: /^\d{4}-/.test(s.cancelamento) ? fmtDay(s.cancelamento) : esc(s.cancelamento) })}</dd>` : ''}
      ${s.totalBRL ? `<dt>${t('Valor')}</dt><dd>${brl(s.totalBRL)}</dd>` : ''}
    </dl>
    ${s.obs ? `<p class="small muted">${esc(d(s.obs))}</p>` : ''}
    <div class="actions">
      <a class="btn" href="${mapsUrl(addrQuery)}" target="_blank" rel="noopener">${t('📍 Abrir no mapa')}</a>
    </div>
  </article>`;
}

function moveCard(m) {
  const icon = { Voo: '✈️', Trem: '🚆', 'Ônibus': '🚌', Balsa: '⛴️', Transfer: '🚐', 'Carro alugado': '🚗' }[m.tipo] || '🧭';
  return `
  <article class="card">
    <div class="kicker"><span>${icon} ${esc(d(m.tipo) || t('Transporte'))}</span>${badge(m.status)}</div>
    <h3>${esc(route(m.trecho))}</h3>
    <dl class="facts">
      <dt>${t('Saída')}</dt><dd>${fmtDayWeek(m.data)} · ${fill(m.hora, 'horário a preencher')}</dd>
      <dt>${t('De')}</dt><dd>${fill(m.origem)}</dd>
      <dt>${t('Para')}</dt><dd>${fill(m.destino)}</dd>
      <dt>${t('Chegada')}</dt><dd>${m.dataChegada ? fmtDayWeek(m.dataChegada) + (m.horaChegada ? ` · ${m.horaChegada}` : '') : (m.horaChegada || `<span class="missing">${t('a preencher')}</span>`)}</dd>
      <dt>${m.tipo === 'Voo' ? esc(d('Voo')) : t('Companhia')}</dt><dd>${fill(m.companhia)}</dd>
      <dt>${t('Reserva')}</dt><dd>${bookingCell(m.codigo, m.pdfs)}</dd>
    </dl>
    ${flightDetails(m)}
    ${m.obs ? `<p class="small muted">${esc(d(m.obs))}</p>` : ''}
    ${m.origem ? `<div class="actions"><a class="btn" href="${mapsUrl(m.origem)}" target="_blank" rel="noopener">${t('📍 Local de embarque')}</a></div>` : ''}
  </article>`;
}

function flightDetails(m) {
  const parts = [];
  if (m.tipo !== 'Voo' && m.trechos && m.trechos.length) {
    const legs = m.trechos.map((l, i) => { const by = 'chegarAte' in l ? l.chegarAte : (i === 0 ? m.chegarAte : null); return `<div class="leg"><div><b>🚆 ${esc(d(l.voo))}</b>${by ? ` <span class="muted">· ${t('cheguem até {h}', { h: by })}</span>` : ''}</div>
      ${l.nota ? `<div class="muted">${esc(d(l.nota))}</div>` : ''}
      ${l.assentos ? `<div class="muted">💺 ${Object.entries(l.assentos).map(([who, v]) => { const [c, a] = String(v).split('/'); return `${esc(who)}: ${t('carro {c}, assento {a}', { c: esc(c), a: esc(a || '—') })}`; }).join(' · ')}</div>` : ''}</div>`; }).join('');
    parts.push(`<div class="legs"><div class="kicker"><span>${t('Lugares')}</span></div>${legs}</div>`);
  } else if (m.trechos && m.trechos.length) {
    const legs = m.trechos.map((l) => {
      const route_ = l.de ? `${esc(l.de)} ${esc(l.sai || '')} → ${esc(l.para)} ${esc(l.chega || '')}` : '';
      const seats = l.assentos ? Object.entries(l.assentos) : [];
      const seatTxt = !seats.length ? ''
        : seats.every(([, v]) => !v) ? `<div class="muted">💺 ${t('assento no check-in')}</div>`
          : `<div class="muted">💺 ${seats.map(([who, v]) => `${esc(who)} ${esc(v || '—')}`).join(' · ')}</div>`;
      return `<div class="leg"><div><b>${esc(l.voo)}</b> ${route_} <span class="muted">· ${t('operado por {x}', { x: esc(l.opera) })}</span></div>${seatTxt}</div>`;
    }).join('');
    parts.push(`<div class="legs"><div class="kicker"><span>${t('Conexões')}</span></div>${legs}</div>`);
  }
  const facts = [];
  if (m.bilhetes) facts.push(`<dt>${t('Bilhetes')}</dt><dd>${Object.entries(m.bilhetes).map(([who, n]) => `${esc(who)}: ${esc(n)}`).join('<br>')}</dd>`);
  if (m.checkinEmail) facts.push(`<dt>${t('E-mail do check-in')}</dt><dd style="word-break:break-all">${esc(m.checkinEmail)}</dd>`);
  if (facts.length) parts.push(`<dl class="facts">${facts.join('')}</dl>`);
  return parts.join('');
}

function activityCard(a) {
  const when = a.inicio ? `${a.inicio}${a.fim ? '–' + a.fim : ''}` : t('horário livre');
  return `
  <article class="card">
    <div class="kicker"><span>🕘 ${when}</span>${badge(a.status)}</div>
    <h3>${esc(d(a.atividade))}</h3>
    ${a.endereco ? `<p class="small muted">${esc(d(a.endereco))}</p>` : ''}
    ${a.obs ? `<p class="small">${esc(d(a.obs))}</p>` : ''}
    ${a.endereco ? `<div class="actions"><a class="btn" href="${mapsUrl(a.endereco + ', ' + (a.cidade || ''))}" target="_blank" rel="noopener">${t('📍 Como chegar')}</a></div>` : ''}
  </article>`;
}

function dayHero(day, kicker) {
  const stay = day.estadia != null ? T.estadias[day.estadia] : null;
  return `
  <section class="hero">${FX.scene(stay ? FX.sceneKey(stay.cidade) : 'transit')}
    <div class="kicker">${kicker || t('Dia {n} de {t}', { n: day.n, t: T.dias.length })}</div>
    <h2>${esc(route(day.titulo))}</h2>
    <div class="sub">${fmtDayWeek(day.data)}${stay ? ` · ${esc(d(stay.pais))}` : ''}</div>
    ${stay ? `<div class="meta"><span class="pill">🕐 ${timezoneLabel(day.data, stay.pais)}</span><button type="button" class="pill pillbtn" data-conv="${esc(stay.moeda)}">💱 ${esc(currencyName(stay.moeda))}</button></div>` : ''}
  </section>`;
}

function dayBody(day) {
  const parts = [];
  if (day.transportes.length) {
    parts.push(`<div class="section"><h2>${t('Deslocamento')}</h2><div class="stack">${day.transportes.map((i) => moveCard(T.transportes[i])).join('')}</div></div>`);
  }
  if (day.checkout != null && day.checkout !== day.estadia) {
    const s = T.estadias[day.checkout];
    parts.push(`<div class="section"><h2>${t('Check-out')}</h2>${stayCard(s, { kicker: t('🧳 Saída de {c}', { c: cityName(s.cidade) }) })}</div>`);
  }
  if (day.estadia != null) {
    const s = T.estadias[day.estadia];
    const label = day.checkin === day.estadia ? t('Check-in hoje') : t('Onde vocês dormem');
    parts.push(`<div class="section"><h2>${label}</h2>${stayCard(s)}</div>`);
  }
  const acts = day.agenda.map((i) => T.agenda[i]);
  parts.push(`<div class="section"><h2>${t('Programação')}</h2>${acts.length
    ? `<div class="stack">${acts.map(activityCard).join('')}</div>`
    : `<div class="card empty">${t('Nenhuma atividade planejada para este dia.')}</div>`}</div>`);
  parts.push(`
    <div class="section"><h2>${t('Minhas notas do dia')}</h2>
      <div class="card">
        <textarea id="daynote" placeholder="${esc(t('Anote o que quiser sobre este dia… (fica só neste celular)'))}">${esc(dayNote(day.data))}</textarea>
        <div class="saved" id="saved"></div>
      </div>
    </div>`);
  return parts.join('');
}

function bindDayNote(day) {
  return () => {
    const ta = $('#daynote');
    if (!ta) return;
    let timer;
    ta.addEventListener('input', () => {
      clearTimeout(timer);
      $('#saved').textContent = t('Salvando…');
      timer = setTimeout(() => {
        const n = loadNotes();
        const v = ta.value;
        if (v.trim()) n.dias[day.data] = v; else delete n.dias[day.data];
        saveNotes(n);
        $('#saved').textContent = t('Salvo ✓');
      }, 400);
    });
  };
}

/* O desenho de vocês três, com o beagle "falando" a mensagem do dia. */
function buddyCard(msg, kicker = 'O copiloto de quatro patas diz') {
  if (!T.foto) return '';
  return `
  <section class="buddy">
    <img src="${T.foto}" alt="${esc(t('Desenho de vocês dois com o beagle'))}">
    <div class="bubble">
      <div class="kicker">🐾 ${esc(t(kicker))}</div>
      <p>${esc(msg)}</p>
      <div class="more">💡 ${t('toque no balão para curiosidades')}</div>
    </div>
  </section>`;
}

function buddyLineForDay(day) {
  if (day.n === T.dias.length) return t('Último dia… já estou com saudade da viagem. Boa volta pra casa! 🏡');
  if (day.transportes.length) {
    const m = T.transportes[day.transportes[0]];
    const tipo = (d(m.tipo) || 'viagem').toLowerCase();
    return t('Hoje é dia de {tipo}: {trecho}. Passaporte à mão e lanchinho na mochila! 🎒', { tipo, trecho: route(m.trecho) });
  }
  const c = cityName(day.titulo);
  if (day.agenda.length) {
    const first = T.agenda[day.agenda[0]];
    return t('Dia {n} em {c}! Primeira parada: {a}. Sapato confortável, hein? 👟', { n: day.n, c, a: d(first.atividade) });
  }
  return t('Dia {n} em {c}. Dia livre: explorem sem pressa e me contem tudo nas notas! 📝', { n: day.n, c });
}

/* =========================================================
   Animações: abertura com a rota, placar, copiloto e festas.
   Quem liga "reduzir movimento" no celular vê o app sem animação.
   ========================================================= */
const FESTA_KEY = 'europa27-festa';
const calm = FX.calm;
const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MAP_POS = { curitiba: [70, 400], londres: [168, 112], amsterda: [246, 84], amsterdam: [246, 84], paris: [196, 176], interlaken: [258, 262], zurique: [300, 210] };
const MAP_LABEL = { curitiba: [0, 26, 'middle'], londres: [-12, 5, 'end'], amsterda: [12, 5, 'start'], amsterdam: [12, 5, 'start'], paris: [-12, 5, 'end'], interlaken: [-12, 20, 'end'], zurique: [12, 5, 'start'] };
const PLANE = 'M12,0Q12,-1.6 9,-1.6L3,-1.6L-3,-10L-6,-10L-2,-1.6L-8,-1.6L-11,-5L-13,-5L-11.5,0L-13,5L-11,5L-8,1.6L-2,1.6L-6,10L-3,10L3,1.6L9,1.6Q12,1.6 12,0Z';
let introDone = Promise.resolve();
let hojeAnimated = false;

/* Abertura: o aviãozinho desenha a rota e as cidades acendem. Toda vez que o app abre. */
/* =========================================================
   Abertura: tela misteriosa (o toque libera o som) + 15 s no ritmo da música.
   Tudo segue o relógio do áudio; as batidas são lidas do próprio trecho (FX.analyze).
   ========================================================= */
const INTRO_EMOJI = { curitiba: '🛫', londres: '💂', amsterda: '🌷', amsterdam: '🌷', paris: '🗼', interlaken: '🏔️', zurique: '🍫' };
const INTRO_LEN = 15;

function introGate(musicReady) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'gate';
    el.setAttribute('role', 'dialog');
    el.innerHTML = `
      <div class="nebula"></div><div class="radar"></div>
      <div class="lines">
        <p class="ln l1">${t('Psiu…')} 🤫</p>
        <p class="ln l2">${t('Algo está prestes a decolar.')}</p>
        <p class="ln l3">${t('Aumente o volume, coloque o fone se quiser,')}<br>${t('e toque para começar.')}</p>
      </div>
      <button type="button" class="go"><span>🎧</span> ${t('Começar')}</button>
      <div class="alt"><button type="button" class="mute">${t('sem som')}</button> · <button type="button" class="skipall">${t('pular abertura')}</button></div>`;
    document.body.appendChild(el);
    const done = (choice) => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 600);
      resolve(choice);
    };
    const go = el.querySelector('.go');
    go.addEventListener('click', () => {
      if (go.disabled) return;
      FX.setSound(true);
      FX.session('playback');
      FX.unmute(); // precisa ser aqui, dentro do toque (iPhone no silencioso)
      FX.resume();
      go.disabled = true;
      go.classList.add('wait');
      go.innerHTML = `<span>🎶</span> ${t('preparando a música…')}`;
      // espera a música baixar (primeira vez com internet lenta), no máximo 15 s
      Promise.race([musicReady, new Promise((r) => setTimeout(r, 15000))]).then(() => done('som'));
    }, { once: false });
    el.querySelector('.mute').addEventListener('click', () => done('mudo'));
    el.querySelector('.skipall').addEventListener('click', () => done('pular'));
  });
}

function starfield(canvas, getSpeed) {
  const g = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = 0, H = 0;
  const size = () => { W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr; };
  size();
  const stars = Array.from({ length: 160 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
  let on = true, prev = performance.now();
  const frame = (now) => {
    if (!on) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const v = getSpeed();
    g.fillStyle = 'rgba(3,6,18,0.35)';
    g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.45, f = Math.min(W, H) * 0.5;
    for (const st of stars) {
      const z0 = st.z;
      st.z -= dt * v;
      if (st.z <= 0.02) { st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; st.z = 1; continue; }
      const x1 = cx + (st.x / st.z) * f, y1 = cy + (st.y / st.z) * f;
      const x0 = cx + (st.x / z0) * f, y0 = cy + (st.y / z0) * f;
      const b = Math.min(1, (1 - st.z) * 1.4);
      g.strokeStyle = `rgba(${200 + 55 * b | 0},${215 + 40 * b | 0},255,${b})`;
      g.lineWidth = (0.6 + 1.8 * (1 - st.z)) * dpr;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return () => { on = false; };
}

async function playIntro() {
  if (calm()) return;
  const stops = [{ k: 'curitiba', name: 'Curitiba' },
    ...T.estadias.map((s) => ({ k: plain(s.cidade), name: cityName(s.cidade) })),
    { k: 'curitiba', name: 'Curitiba' }].filter((s) => MAP_POS[s.k]);
  if (stops.length < 3) return;

  // a música começa a carregar enquanto a tela misteriosa aparece
  const musicData = T.intro
    ? docBytes(T.intro.id).then(async (bytes) => ({ bytes, buf: await FX.decode(bytes) })).catch(() => null)
    : Promise.resolve(null);
  const choice = T.intro ? await introGate(musicData) : 'mudo';
  if (choice === 'pular') { FX.session('ambient'); FX.release(); return; }
  const md = await Promise.race([musicData, new Promise((r) => setTimeout(() => r(null), choice === 'som' ? 300 : 2500))]);
  const buf = md && md.buf;
  const beat = buf ? FX.analyze(buf) : null;

  /* ---- monta a cena */
  let path = `M${MAP_POS[stops[0].k]}`;
  const prefixes = [];
  for (let i = 1; i < stops.length; i++) {
    const [x0, y0] = MAP_POS[stops[i - 1].k], [x1, y1] = MAP_POS[stops[i].k];
    const bend = i === 1 ? -0.22 : i === stops.length - 1 ? -0.28 : 0.3;
    const cx = (x0 + x1) / 2 - (y1 - y0) * bend, cy = (y0 + y1) / 2 + (x1 - x0) * bend;
    path += ` Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1},${y1}`;
    prefixes.push(path);
  }
  const cities = stops.slice(0, -1).map((st, i) => {
    const [x, y] = MAP_POS[st.k], [lx, ly, anchor] = MAP_LABEL[st.k];
    return `<g class="city"><circle class="ring" cx="${x}" cy="${y}" r="6"/><circle class="dot" cx="${x}" cy="${y}" r="6"/>
      <text x="${x + lx}" y="${y + ly}" text-anchor="${anchor}">${esc(st.name)}</text></g>`;
  }).join('');
  const title = LANG === 'en' ? 'EUROPE 2027' : 'EUROPA 2027';
  const people = (T.eta || []).map((e) => e.pessoa).filter(Boolean);
  const today = todayISO();
  const left = diffDays(today, T.viagem.inicio);
  const dayIdx = T.dias.findIndex((d) => d.data === today);
  const status = left > 0 ? t(left === 1 ? 'Falta {n} dia' : 'Faltam {n} dias', { n: left })
    : dayIdx >= 0 ? t('Dia {n} de {total}', { n: dayIdx + 1, total: T.dias.length }) : t('Que viagem! ❤️');
  const finale = left > 0 ? t('Boa viagem') + ' ✈️' : dayIdx >= 0 ? t('Aproveitem!') + ' ✨' : t('Até a próxima!') + ' 🌍';

  const el = document.createElement('div');
  el.className = 'intro v2';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', title);
  el.innerHTML = `
    <canvas class="stars"></canvas><div class="glow"></div><div class="flash"></div>
    <section class="sc sc-title">
      <h2>${[...title].map((c) => `<span class="lt">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h2>
      <div class="sub">${fmtDay(T.viagem.inicio)} – ${fmtDay(T.viagem.fim)}</div>
    </section>
    <section class="sc sc-map">
      <svg viewBox="10 50 360 400"><path class="ghost" d="${path}"/><path class="trail" d="${path}"/><path class="measure" d=""/>
        ${cities}<path class="plane" d="${PLANE}" transform="translate(${MAP_POS.curitiba})"/></svg>
      <div class="citycard"><div class="em"></div><div class="nm"></div></div>
    </section>
    <section class="sc sc-us">
      ${T.foto ? `<div class="ph"><img src="${T.foto}" alt=""></div>` : ''}
      <div class="names">${esc(people.length ? people.join(' & ') : t('Viajantes'))}</div>
      <div class="co">+ ${t('o copiloto')} 🐾</div>
      <div class="st">${esc(status)}</div>
    </section>
    <section class="sc sc-end"><h2>${esc(finale)}</h2></section>
    <button type="button" class="skip">${t('Pular')} ›</button>`;
  document.body.appendChild(el);

  const $$ = (q) => el.querySelector(q);
  const trail = $$('.trail'), plane = $$('.plane'), measure = $$('.measure');
  const L = trail.getTotalLength();
  const marks = [0, ...prefixes.map((pp) => { measure.setAttribute('d', pp); return measure.getTotalLength(); })];
  const groups = el.querySelectorAll('.city');
  trail.style.strokeDasharray = L;
  trail.style.strokeDashoffset = L;

  /* ---- relógio: o do áudio (se tocar) ou o do celular */
  // toca pelo motor de áudio (com batidas); se o celular não decodificar, pelo player do próprio celular
  const music = choice === 'som' && md ? (buf && FX.playBuffer(buf, 1.5)) || FX.playMedia(md.bytes, 1.5) : null;
  if (!music) { FX.session('ambient'); FX.release(); }
  const t0 = performance.now();
  const now = () => (music ? Math.max(0, music.time()) : (performance.now() - t0) / 1000);
  const onsets = beat ? beat.onsets : Array.from({ length: 30 }, (_, i) => ({ t: 0.5 + i * 0.5, s: i % 2 ? 0.5 : 0.9 }));
  const pulseAt = (x) => (beat ? beat.at(x) : Math.max(0, 1 - ((x % 0.5) / 0.25)) * 0.8);
  // encaixa um instante na batida mais próxima (se houver uma perto)
  const snap = (x, w = 0.18) => {
    let best = x, d = w;
    for (const o of onsets) { const dd = Math.abs(o.t - x); if (dd < d) { d = dd; best = o.t; } }
    return best;
  };

  /* ---- roteiro (segundos) */
  const ev = [];
  const at = (x, fn) => ev.push({ t: x, fn });
  const scene = (name) => el.querySelectorAll('.sc').forEach((x) => x.classList.toggle('on', x.classList.contains(name)));
  at(0, () => scene('sc-title'));
  const letters = el.querySelectorAll('.lt');
  letters.forEach((lt, i) => at(snap(0.35 + i * 0.22, 0.09), () => lt.classList.add('on')));
  at(snap(2.85), () => $$('.sc-title').classList.add('subon'));
  at(snap(3.5), () => scene('sc-map'));
  const N = stops.length;
  const arrive = [snap(3.7)];
  for (let i = 1; i < N; i++) arrive.push(snap(3.9 + i * (6.0 / (N - 1)), 0.22));
  const card = $$('.citycard');
  stops.forEach((st, i) => at(arrive[i], () => {
    const g = groups[i % groups.length];
    g.classList.remove('on'); void g.getBBox(); g.classList.add('on');
    card.querySelector('.em').textContent = i === N - 1 ? '🏡' : INTRO_EMOJI[st.k] || '📍';
    card.querySelector('.nm').textContent = st.name;
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  }));
  const usAt = snap(10.3);
  at(usAt, () => scene('sc-us'));
  let bursts = 0;
  onsets.filter((o) => o.t > usAt + 0.3 && o.t < 12.4 && o.s > 0.7).forEach((o) => at(o.t, () => {
    if (bursts++ < 3) FX.burst({ emoji: ['✨', '⭐', '💛', '🐾'], count: 18 });
  }));
  const endAt = snap(12.7);
  at(endAt, () => { scene('sc-end'); if (music) music.stop(INTRO_LEN - endAt - 0.1); });
  onsets.forEach((o) => { if (o.s > 0.45) at(o.t, () => kick(o.s)); });
  ev.sort((p, q) => p.t - q.t);

  const flash = $$('.flash');
  let boost = 0;
  function kick(s) {
    boost = Math.max(boost, s);
    flash.style.opacity = (0.12 + 0.22 * s).toFixed(2);
    requestAnimationFrame(() => { flash.style.opacity = 0; });
  }
  let pulse = 0;
  const stopStars = starfield($$('.stars'), () => 0.35 + pulse * 1.4 + boost * 2.2);

  return new Promise((resolve) => {
    let finished = false, k = 0;
    const finish = (fast) => {
      if (finished) return;
      finished = true;
      if (music) music.stop(fast ? 0.6 : 0.3);
      FX.session('ambient');
      setTimeout(() => FX.release(), 900);
      el.classList.add('out');
      setTimeout(() => { stopStars(); el.remove(); resolve(); }, 600);
    };
    $$('.skip').addEventListener('click', () => finish(true));
    const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    const tick = () => {
      if (finished) return;
      const x = now();
      while (k < ev.length && ev[k].t <= x) ev[k++].fn();
      pulse = pulse * 0.6 + pulseAt(x) * 0.4;
      boost *= 0.9;
      el.style.setProperty('--p', pulse.toFixed(3));
      // avião: de cidade em cidade, chegando na batida
      if (x >= arrive[0]) {
        let i = 1;
        while (i < N - 1 && x > arrive[i]) i++;
        const seg = Math.max(0, Math.min(1, (x - arrive[i - 1]) / (arrive[i] - arrive[i - 1])));
        const len = Math.min(L, marks[i - 1] + (marks[i] - marks[i - 1]) * ease(seg));
        trail.style.strokeDashoffset = L - len;
        const pt = trail.getPointAtLength(len);
        const a1 = trail.getPointAtLength(Math.min(len, L - 1)), b1 = trail.getPointAtLength(Math.min(len, L - 1) + 1);
        plane.setAttribute('transform', `translate(${pt.x},${pt.y}) rotate(${Math.atan2(b1.y - a1.y, b1.x - a1.x) * 180 / Math.PI}) scale(${1 + pulse * 0.25})`);
      }
      if (x >= INTRO_LEN) { finish(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => finish(), (INTRO_LEN + 4) * 1000); // segurança, caso o celular pause a animação
  });
}

/* Placar de aeroporto: os números giram e param no valor certo. */
const flipNum = (n) => `<span class="flipboard" role="img" aria-label="${n}">${String(n).split('')
  .map((c) => `<span class="flip" aria-hidden="true">${c}</span>`).join('')}</span>`;
let lastClack = 0;
function clack() {
  const now = performance.now();
  if (now - lastClack > 45) { lastClack = now; FX.play('clack'); }
}
function runFlips(root) {
  root.querySelectorAll('.flip').forEach((cell, i) => {
    const final = cell.textContent;
    const stopAt = performance.now() + 500 + i * 170;
    const tick = () => {
      if (!cell.isConnected) return;
      const done = performance.now() >= stopAt;
      cell.textContent = done ? final : String(Math.floor(Math.random() * 10));
      cell.classList.remove('tick', 'land');
      void cell.offsetWidth; // reinicia a animação CSS
      cell.classList.add(done ? 'land' : 'tick');
      clack();
      if (!done) setTimeout(tick, 80);
    };
    tick();
  });
}

/* Festas: datas especiais com som, confete e carimbo no passaporte (uma vez por dia). */
const flagOf = (pais) => {
  const p = plain(pais);
  if (/reino|ingl|united|england/.test(p)) return '🇬🇧';
  if (/holand|paises baixos|nether/.test(p)) return '🇳🇱';
  if (/fran/.test(p)) return '🇫🇷';
  if (/sui|switz/.test(p)) return '🇨🇭';
  return '🎉';
};
const CITY_FX = {
  london: { emoji: ['☂️', '💂', '🫖', '🎡'], sound: 'london', icon: '🎡', ink: '#b3261e' },
  amsterdam: { emoji: ['🌷', '🚲', '🧀', '🌷'], sound: 'amsterdam', icon: '🌷', ink: '#d9631b' },
  paris: { emoji: ['🥐', '🗼', '❤️', '🥖'], sound: 'paris', icon: '🗼', ink: '#1f4e9c' },
  interlaken: { emoji: ['🏔️', '❄️', '🪂', '🧀'], sound: 'interlaken', icon: '🏔️', ink: '#2f7a4d' },
  zurich: { emoji: ['🍫', '⛵', '⌚', '🧀'], sound: 'zurich', icon: '⛵', ink: '#7a2f8f' },
  home: { emoji: ['🏡', '❤️', '🐶'], sound: 'home', icon: '🏡', ink: '#16324f' },
};
const addDays = (iso, n) => { const x = toDate(iso); x.setDate(x.getDate() + n); return isoOf(x); };
function easterISO(y) { // computus (Meeus/Jones/Butcher)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
function stamps() {
  const { inicio, fim } = T.viagem;
  const list = [{ city: 'Curitiba', label: t('Embarque'), date: inicio, icon: '✈️', ink: '#16324f' }];
  T.estadias.forEach((s) => {
    const fx = CITY_FX[FX.sceneKey(s.cidade)] || CITY_FX.home;
    list.push({ city: cityName(s.cidade), label: d(s.pais), date: s.chegada, icon: fx.icon, ink: fx.ink });
  });
  list.push({ city: 'Curitiba', label: t('De volta pra casa'), date: fim, icon: '🏡', ink: '#8a5a12' });
  return list;
}
const STAMP_SHAPES = ['round', 'rect', 'oct', 'round', 'rect', 'oct', 'round'];
function stampHTML(st, i, done, today) {
  const dt = toDate(st.date);
  const date = `${String(dt.getDate()).padStart(2, '0')} ${MES[LANG][dt.getMonth()].toUpperCase()} ${dt.getFullYear()}`;
  const left = today ? diffDays(today, st.date) : 0;
  const lbl = done ? esc(st.label) : left === 1 ? t('amanhã') : t('em {n} dias', { n: left });
  return `<div class="stamp ${STAMP_SHAPES[i % STAMP_SHAPES.length]}${done ? ' done' : ' todo'}" style="--ink:${st.ink};--rot:${((i * 37) % 17) - 8}deg">
    <div class="ic">${st.icon}</div><div class="city">${esc(st.city.toUpperCase())}</div><div class="lbl">${lbl}</div>${done ? `<div class="dt">${date}</div>` : ''}</div>`;
}
const MILESTONES = [100, 60, 50, 30, 15, 10, 7, 5, 3, 2, 1];
function festaFor(today) {
  const { inicio, fim } = T.viagem;
  const md = today.slice(5);
  const all = stamps();
  if (md === '12-24' || md === '12-25') {
    return { emoji: '🎄', title: t('Feliz Natal!'), sub: t('No próximo Natal vocês já vão ter histórias da Europa pra contar. 🎁'), sound: 'jingle', rain: ['❄️', '🎁', '⭐', '🎄'] };
  }
  if (md === '12-31') return { emoji: '🥂', title: t('Último dia do ano!'), sub: t('O próximo ano é o da Europa. Que venha 2027! ✨'), fireworks: true };
  if (md === '01-01') return { emoji: '🎆', title: t('Feliz Ano Novo!'), sub: t('2027 chegou: o ano da Europa começou! ✨'), fireworks: true };
  if (today < inicio) {
    const left = diffDays(today, inicio);
    if (!MILESTONES.includes(left)) return null;
    return left === 1
      ? { emoji: '🧳', title: t('Amanhã é o grande dia!'), sub: t('Malas prontas? Passaportes na bolsa? Amanhã tem Europa! ✈️'), sound: 'chime', burst: ['✈️', '🧳', '🌍'] }
      : { emoji: '⏳', title: t('Faltam {n} dias!', { n: left }), sub: t('A contagem regressiva está andando. Europa logo ali! 🌍'), sound: 'chime', burst: ['🎉', '✈️', '🌍'] };
  }
  if (today === inicio) {
    return { emoji: '✈️', title: t('Boa viagem!'), sub: t('Hoje começa a Europa 2027! Passaporte na mão e coração cheio. 🐾'), sound: 'takeoff', burst: ['✈️', '🧳', '🌍'], stamp: 0 };
  }
  const day = T.dias.find((x) => x.data === today);
  const stay = day && day.estadia != null ? T.estadias[day.estadia] : null;
  if (stay && today === easterISO(+today.slice(0, 4))) {
    return { emoji: '🐣', title: t('Feliz Páscoa em {c}!', { c: cityName(stay.cidade) }), sub: t('Hoje vale procurar ovo de chocolate pela cidade! 🍫'), sound: 'sparkle', rain: ['🥚', '🐣', '🍫', '🐰'] };
  }
  if (day && day.checkin != null) {
    const s = T.estadias[day.checkin];
    const fx = CITY_FX[FX.sceneKey(s.cidade)] || CITY_FX.home;
    const c = cityName(s.cidade);
    return { emoji: flagOf(s.pais), title: t('Bem-vindos a {c}!', { c }), sub: t('Primeiro dia em {c}. Aproveitem cada minuto!', { c }), sound: fx.sound, burst: fx.emoji, stamp: day.checkin + 1 };
  }
  if (today === addDays(fim, 1)) {
    return { emoji: '🏡', title: t('Bem-vindos de volta!'), sub: t('Que viagem! Agora é hora de matar a saudade de casa… e do copiloto. 🐶'), sound: 'home', burst: ['🏡', '❤️', '🐶'], stamp: all.length - 1 };
  }
  return null;
}
function maybeFesta(today) {
  const f = festaFor(today);
  if (!f || localStorage.getItem(FESTA_KEY) === today) return;
  localStorage.setItem(FESTA_KEY, today);
  const st = f.stamp != null ? stamps()[f.stamp] : null;
  const el = document.createElement('div');
  el.className = 'festa';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', f.title);
  el.innerHTML = `<div class="card">
    ${st ? `<div class="festa-stamp">${stampHTML(st, f.stamp, true)}</div>` : `<div class="emoji">${f.emoji}</div>`}
    <h2>${esc(f.title)}${st ? ` ${f.emoji}` : ''}</h2>
    <p class="muted">${esc(f.sub)}</p>
    ${st ? `<a class="btn block pp-link" href="#/passaporte">🛂 ${t('Ver passaporte')}</a>` : ''}
    <button class="btn primary block" type="button">${t('Vamos lá!')}</button></div>`;
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('button, a')) close();
    else if (e.target.closest('.emoji, .festa-stamp')) FX.play(f.sound || 'sparkle');
  });
  document.body.appendChild(el);
  if (f.sound) FX.play(f.sound);
  if (f.fireworks) FX.fireworks(8);
  if (f.rain) FX.rain(f.rain, { count: 30, seconds: 6 });
  const party = () => { if (f.burst) { FX.play('pop'); FX.burst({ emoji: f.burst }); } };
  if (st) setTimeout(() => { FX.play('stamp'); FX.buzz(40); party(); }, 480);
  else setTimeout(party, 250);
}

/* Passaporte: um carimbo por cidade, carimbado no dia da chegada. */
function viewPassaporte() {
  const today = todayISO();
  const list = stamps();
  const done = list.map((st) => today >= st.date);
  const count = done.filter(Boolean).length;
  const people = (T.eta || []).map((e) => e.pessoa).filter(Boolean);
  const names = people.length ? people.join(' & ') : t('Viajantes');
  const pad = (x) => (x + '<'.repeat(44)).slice(0, 44);
  const mrz1 = pad('P<BRAEUROPA<<' + plain(people.join('<<')).toUpperCase().replace(/[^A-Z<]/g, '<'));
  const mrz2 = pad(`E27<${T.viagem.inicio.replace(/-/g, '').slice(2)}<CWB<LHR<AMS<CDG<ZRH<<${T.dias.length}`);
  return {
    title: t('Passaporte'), tab: 'mais', back: '#/mais',
    html: `
    <section class="passport">
      <div class="pp-head"><span>🛂 ${t('PASSAPORTE DE VIAGEM')}</span><span>EUROPA 2027</span></div>
      <div class="pp-bio">
        ${T.foto ? `<img src="${T.foto}" alt="${esc(t('Desenho de vocês dois com o beagle'))}">` : ''}
        <div class="pp-data">
          <div class="pp-k">${t('Titulares')}</div><div class="pp-v">${esc(names)}</div>
          <div class="pp-k">${t('Copiloto')}</div><div class="pp-v">🐾 Beagle</div>
          <div class="pp-k">${t('Validade')}</div><div class="pp-v">${fmtDay(T.viagem.inicio)} – ${fmtDay(T.viagem.fim)} ${T.viagem.fim.slice(0, 4)}</div>
        </div>
      </div>
      <div class="pp-mrz">${esc(mrz1)}<br>${esc(mrz2)}</div>
    </section>
    <section class="visas">
      <div class="pp-title"><span>${t('Carimbos')}</span><span>${count}/${list.length}</span></div>
      <div class="stamps">${list.map((st, i) => stampHTML(st, i, done[i], today)).join('')}</div>
      ${count === 0 ? `<p class="small muted pp-note">${t('Os carimbos aparecem sozinhos no dia em que vocês chegam em cada cidade.')}</p>` : ''}
    </section>
    ${albumHTML()}`,
    after: () => {
      if (calm()) return;
      const view = $('#view');
      view.querySelectorAll('.stamp.done').forEach((el, i) => {
        el.classList.add('thump');
        el.style.animationDelay = `${0.35 + i * 0.45}s`;
        setTimeout(() => {
          if (!el.isConnected) return;
          FX.play('stamp'); FX.buzz(25);
          view.querySelector('.visas').classList.remove('shake');
          void view.offsetWidth;
          view.querySelector('.visas').classList.add('shake');
        }, 350 + i * 450 + 160);
      });
    },
  };
}

/* Progresso da viagem (topo do Roteiro): o aviãozinho anda de Curitiba a Curitiba. */
function tripProgress(today) {
  const { inicio, fim } = T.viagem;
  const len = T.dias.length;
  let pct, label;
  if (today < inicio) { pct = 0; label = t('Decolagem em {n} dias', { n: diffDays(today, inicio) }); }
  else if (today > fim) { pct = 100; label = t('Viagem concluída'); }
  else {
    const n = diffDays(inicio, today) + 1;
    pct = Math.round(((n - 1) / Math.max(1, len - 1)) * 100);
    label = t('Dia {n} de {t}', { n, t: len });
  }
  const dots = stamps().map((st) => {
    const pos = Math.min(100, Math.max(0, (diffDays(inicio, st.date) / Math.max(1, len - 1)) * 100));
    return `<i class="dot${today >= st.date ? ' on' : ''}" style="left:${pos.toFixed(1)}%" title="${esc(st.city)}"></i>`;
  }).join('');
  return `<a class="card progress" href="#/passaporte">
    <div class="kicker"><span>${label}</span><span>🛂 ${t('Passaporte')} ›</span></div>
    <div class="track"><div class="fill" style="--p:${pct}%"></div>${dots}
      <svg class="pplane" style="--p:${pct}%" viewBox="-14 -11 28 22"><path d="${PLANE}"/></svg></div>
    <div class="ends"><span>Curitiba</span><span>Curitiba</span></div></a>`;
}

/* Na tela Hoje: placar e copiloto animam quando o app abre; neve no Natal; festa se for dia especial. */
let stopSnow = null;
function animateHoje() {
  introDone.then(() => {
    const view = $('#view');
    if (!hojeAnimated && !calm()) {
      runFlips(view);
      const b = view.querySelector('.buddy');
      if (b) b.classList.add('pop');
    }
    hojeAnimated = true;
    const name = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (name !== '' && name !== 'hoje') return;
    const today = todayISO();
    const day = T.dias.find((x) => x.data === today);
    const stay = day && day.estadia != null ? T.estadias[day.estadia] : null;
    const nextStay = T.estadias.find((s) => s.chegada >= today);
    factCity = stay ? FX.sceneKey(stay.cidade) : today >= T.viagem.inicio && nextStay ? FX.sceneKey(nextStay.cidade) : null;
    armIdle();
    scheduleFind();
    const md = today.slice(5);
    if ((md === '12-24' || md === '12-25') && !stopSnow) stopSnow = FX.snow();
    maybeFesta(today);
  });
}

/* Toques escondidos: placar gira de novo; copiloto late; 5 toques rápidos = o beagle sai correndo. */
let buddyTaps = [];
document.addEventListener('click', (e) => {
  const board = e.target.closest && e.target.closest('.flipboard');
  if (board && !calm()) runFlips(board);
  const bubble = e.target.closest && e.target.closest('.buddy .bubble');
  if (bubble) nextFact(bubble);
});
document.addEventListener('pointerdown', (e) => {
  const img = e.target.closest && e.target.closest('.buddy img, .team img, .pp-bio img');
  if (!img) return;
  const now = Date.now();
  buddyTaps = buddyTaps.filter((x) => now - x < 3000).concat(now);
  const buddy = img.closest('.buddy');
  if (buddy && buddy.classList.contains('sleep')) { wakeBuddy(buddy); return; }
  if (!calm()) { img.classList.remove('hop'); void img.offsetWidth; img.classList.add('hop'); }
  if (buddyTaps.length >= 5) {
    buddyTaps = [];
    FX.dogRun(); FX.buzz([30, 60, 30]);
    toast(t('Você achou o segredo do copiloto! 🐾'));
  } else FX.play(buddyTaps.length % 2 ? 'woof' : 'squeak');
});

/* Sacudir o celular: o beagle atravessa a tela (Android direto; iPhone pede permissão em Mais). */
let lastShake = 0;
function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || !T) return;
  if (Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 32 && Date.now() - lastShake > 4000) {
    lastShake = Date.now();
    FX.dogRun(); FX.buzz(60);
  }
}
const needsMotionPermission = () => !!(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function');
if (window.DeviceMotionEvent && !needsMotionPermission()) addEventListener('devicemotion', onMotion);

/* Curiosidades: o copiloto conta uma por toque no balão. */
const FACTS = {
  london: [
    ['“Big Ben” é o nome do sino. A torre se chama Elizabeth Tower desde 2012.', '“Big Ben” is the name of the bell. The tower has been called Elizabeth Tower since 2012.'],
    ['O metrô de Londres, de 1863, é o mais antigo do mundo.', 'The London Underground, opened in 1863, is the oldest metro in the world.'],
    ['A London Eye tem 32 cápsulas, uma para cada distrito de Londres.', 'The London Eye has 32 capsules, one for each London borough.'],
    ['Os grandes museus nacionais de Londres, como o British Museum, têm entrada gratuita.', "London's big national museums, like the British Museum, are free to enter."],
    ['A troca da guarda no Palácio de Buckingham acontece em vários dias da semana. Vale conferir a agenda antes.', 'The Changing of the Guard at Buckingham Palace happens on several days a week. Check the schedule first.'],
  ],
  amsterdam: [
    ['Amsterdã tem mais bicicletas do que moradores.', 'Amsterdam has more bicycles than residents.'],
    ['A cidade tem cerca de 165 canais e mais de 1.500 pontes.', 'The city has about 165 canals and more than 1,500 bridges.'],
    ['As casas de canal têm um gancho no topo para içar os móveis pela janela: as escadas são estreitas demais!', 'Canal houses have a hook at the top to hoist furniture through the windows: the stairs are too narrow!'],
    ['Boa parte de Amsterdã fica abaixo do nível do mar.', 'A good part of Amsterdam lies below sea level.'],
    ['Cuidado com as ciclovias vermelhas: lá a preferência é sempre das bicicletas. 🚲', 'Watch out for the red bike lanes: bikes always have right of way there. 🚲'],
  ],
  paris: [
    ['Depois que escurece, a Torre Eiffel pisca por 5 minutos a cada hora cheia.', 'After dark, the Eiffel Tower sparkles for 5 minutes on every hour.'],
    ['A Torre Eiffel foi feita para a Exposição de 1889 e era para ser temporária.', 'The Eiffel Tower was built for the 1889 World Fair and was meant to be temporary.'],
    ['Com o calor do verão, o ferro dilata e a Torre Eiffel fica até uns 15 cm mais alta.', 'In summer heat the iron expands and the Eiffel Tower grows up to about 15 cm taller.'],
    ['O Louvre é o museu mais visitado do mundo.', 'The Louvre is the most visited museum in the world.'],
    ['O “ponto zero” das estradas da França fica no chão, em frente à Notre-Dame.', "The “point zero” of France's roads is set in the ground in front of Notre-Dame."],
  ],
  interlaken: [
    ['Interlaken quer dizer “entre lagos”: fica entre o lago de Thun e o de Brienz.', 'Interlaken means “between lakes”: it sits between Lake Thun and Lake Brienz.'],
    ['A estação do Jungfraujoch, a 3.454 m, é a mais alta da Europa.', 'The Jungfraujoch station, at 3,454 m, is the highest in Europe.'],
    ['Interlaken é um dos lugares mais famosos do mundo para voar de parapente. 🪂', 'Interlaken is one of the most famous places in the world for paragliding. 🪂'],
    ['Na Suíça, os trens são famosos pela pontualidade: atraso de poucos minutos já vira notícia.', 'Swiss trains are famous for punctuality: a few minutes late is already news.'],
  ],
  zurich: [
    ['Zurique tem mais de 1.200 fontes, e a água de quase todas é potável.', 'Zurich has more than 1,200 fountains, and the water in almost all of them is drinkable.'],
    ['O relógio da igreja de St. Peter tem o maior mostrador de igreja da Europa: 8,7 m.', "St. Peter's church clock has the largest church clock face in Europe: 8.7 m."],
    ['Zurique é a maior cidade da Suíça, mas a capital é Berna.', "Zurich is Switzerland's largest city, but the capital is Bern."],
    ['Os suíços comem cerca de 10 kg de chocolate por pessoa por ano. 🍫', 'The Swiss eat about 10 kg of chocolate per person per year. 🍫'],
  ],
};
let factCity = null;
const factBag = {};
function pickFact(city) {
  const keys = Object.keys(FACTS);
  const k = FACTS[city] ? city : keys[Math.floor(Math.random() * keys.length)];
  if (!factBag[k] || !factBag[k].length) factBag[k] = FACTS[k].map((_, i) => i).sort(() => Math.random() - 0.5);
  const [pt, en] = FACTS[k][factBag[k].pop()];
  return { k, text: LANG === 'en' ? en : pt };
}
const FACT_CITY_NAME = { london: 'Londres', amsterdam: 'Amsterdã', paris: 'Paris', interlaken: 'Interlaken', zurich: 'Zurique' };
function nextFact(bubble) {
  const buddy = bubble.closest('.buddy');
  if (buddy.classList.contains('sleep')) { wakeBuddy(buddy); return; }
  const f = pickFact(factCity);
  const p = bubble.querySelector('p');
  bubble.querySelector('.kicker').textContent = `💡 ${t('Você sabia?')} · ${cityName(FACT_CITY_NAME[f.k])}`;
  p.textContent = f.text;
  bubble.classList.remove('flipin'); void bubble.offsetWidth; bubble.classList.add('flipin');
  FX.play('sparkle');
}

/* O copiloto cochila se ninguém mexe no app (mais rápido à noite). */
let idleTimer = null;
function armIdle() {
  clearTimeout(idleTimer);
  const b = $('#view .buddy');
  if (!b || b.classList.contains('sleep')) return;
  const h = new Date().getHours();
  idleTimer = setTimeout(() => sleepBuddy(b), h >= 23 || h < 6 ? 8000 : 45000);
}
['pointerdown', 'scroll', 'keydown'].forEach((ev) => addEventListener(ev, () => { if (idleTimer) armIdle(); }, { passive: true }));
function sleepBuddy(b) {
  if (!b.isConnected || calm()) return;
  const p = b.querySelector('.bubble p');
  b.dataset.msg = p.textContent;
  b.dataset.kick = b.querySelector('.bubble .kicker').textContent;
  b.classList.add('sleep');
  p.textContent = t('Zzz… cochilando. Toque em mim para me acordar 💤');
}
function wakeBuddy(b) {
  b.classList.remove('sleep');
  const p = b.querySelector('.bubble p');
  p.textContent = t('Ah! Cochilei… 🥱');
  FX.play('yawn');
  const img = b.querySelector('img');
  img.classList.remove('hop'); void img.offsetWidth; img.classList.add('hop');
  setTimeout(() => { if (b.isConnected && !b.classList.contains('sleep')) { p.textContent = b.dataset.msg; b.querySelector('.bubble .kicker').textContent = b.dataset.kick; } }, 2200);
  armIdle();
}

/* Achados: de vez em quando alguma coisa passa pela tela. Tocar = pegar e guardar no álbum. */
const FINDS_KEY = 'europa27-achados';
const FINDS = [
  { id: 'balao', icon: '🎈', name: 'Balão viajante', hint: 'aparece de dia', move: 'rise', sound: 'pop', when: (tod) => tod !== 'night' },
  { id: 'estrela', icon: '🌠', name: 'Estrela cadente', hint: 'só à noite', move: 'shoot', sound: 'sparkle', when: (tod) => tod === 'night' || tod === 'dusk' },
  { id: 'pombo', icon: '🕊️', name: 'Pombo turista', hint: 'anda por aí', move: 'walk', sound: 'flap' },
  { id: 'aviao', icon: '📨', name: 'Avião de papel', hint: 'traz um bilhete', move: 'glide', sound: 'swish' },
  { id: 'arcoiris', icon: '🌈', name: 'Arco-íris', hint: 'depois da chuva', move: 'fade', sound: 'lucky', when: (tod) => tod === 'day' || tod === 'dawn' },
  { id: 'pato', icon: '🦆', name: 'Patinho do canal', hint: 'gosta de água', move: 'swim', sound: 'quack' },
  { id: 'trevo', icon: '🍀', name: 'Trevo de quatro folhas', hint: 'muito raro', move: 'peek', sound: 'lucky', weight: 0.35 },
  { id: 'ovni', icon: '🛸', name: 'OVNI europeu', hint: 'raríssimo', move: 'ufo', sound: 'ufo', weight: 0.2 },
];
const loadFinds = () => { try { return JSON.parse(localStorage.getItem(FINDS_KEY)) || {}; } catch (e) { return {}; } };
let findsThisSession = 0, findTimer = null;
function scheduleFind() {
  clearTimeout(findTimer);
  if (calm() || findsThisSession >= 3 || Math.random() > 0.7) return;
  findTimer = setTimeout(spawnFind, 5000 + Math.random() * 15000);
}
function spawnFind(forceId) {
  if (document.querySelector('.festa, .intro, .find')) { if (!forceId) scheduleFind(); return; }
  const tod = FX.timeOfDay(), have = loadFinds();
  const pool = FINDS.filter((f) => (forceId ? f.id === forceId : !f.when || f.when(tod)));
  if (!pool.length) return;
  const weights = pool.map((f) => (f.weight || 1) * (have[f.id] ? 1 : 2.2));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0), f = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { f = pool[i]; break; } }
  findsThisSession++;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `find move-${f.move}`;
  el.setAttribute('aria-label', t(f.name));
  el.style.setProperty('--x', `${10 + Math.random() * 70}vw`);
  el.style.setProperty('--y', `${18 + Math.random() * 45}vh`);
  el.innerHTML = `<span>${f.icon}</span>`;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); catchFind(el, f); }, { once: true });
  el.addEventListener('animationend', (e) => { if (e.target === el && !el.classList.contains('caught')) el.remove(); });
  document.body.appendChild(el);
  if (f.id === 'ovni') FX.play('ufo');
  if (f.id === 'pato') FX.play('quack');
  if (f.id === 'pombo') FX.play('coo');
}
function catchFind(el, f) {
  const r = el.getBoundingClientRect();
  el.classList.add('caught');
  setTimeout(() => el.remove(), 450);
  FX.burstAt(r.left + r.width / 2, r.top + r.height / 2, [f.icon, '✨']);
  FX.play(f.sound); FX.buzz(30);
  const have = loadFinds();
  const isNew = !have[f.id];
  have[f.id] = (have[f.id] || 0) + 1;
  localStorage.setItem(FINDS_KEY, JSON.stringify(have));
  const got = FINDS.filter((x) => have[x.id]).length;
  if (f.id === 'aviao') { showNote(); return; }
  toast(`${f.icon} ${t(f.name)}! ${isNew ? t('Novo no álbum!') : t('Pegou!')} (${got}/${FINDS.length})`);
}
function showNote() {
  const f = pickFact(factCity);
  const el = document.createElement('div');
  el.className = 'festa note';
  el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="card"><div class="emoji">📨</div><h2>${t('Bilhete do avião de papel')}</h2>
    <p class="muted">💡 ${esc(f.text)}</p><button class="btn primary block" type="button">${t('Legal!')}</button></div>`;
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('button')) { el.classList.add('out'); setTimeout(() => el.remove(), 350); } });
  document.body.appendChild(el);
}
function albumHTML() {
  const have = loadFinds();
  const got = FINDS.filter((f) => have[f.id]).length;
  return `<section class="visas album">
    <div class="pp-title"><span>${t('Achados da viagem')}</span><span>${got}/${FINDS.length}</span></div>
    <div class="finds">${FINDS.map((f) => (have[f.id]
      ? `<div class="fnd got"><div class="ic">${f.icon}</div><div class="nm">${t(f.name)}</div><div class="ct">×${have[f.id]}</div></div>`
      : `<div class="fnd"><div class="ic">❔</div><div class="nm">???</div><div class="ct">${t(f.hint)}</div></div>`)).join('')}</div>
    <p class="small pp-note">${t('Fiquem de olho na tela Hoje: de vez em quando alguma coisa passa voando, andando ou nadando. Toquem para pegar!')}</p>
  </section>`;
}

/* Tempo real: contagem até a decolagem e acompanhamento de voos/trens no dia. */
const zoneOf = (place) => {
  const p = plain(place);
  if (/curitiba|cwb|gru|sao paulo/.test(p)) return 'br';
  if (/bog/.test(p)) return 'bog';
  if (/londres|london|lhr/.test(p)) return 'uk';
  return 'cet';
};
const utcOffset = (zone, iso) => {
  const summer = iso >= '2027-03-28';
  return zone === 'br' ? -3 : zone === 'bog' ? -5 : zone === 'uk' ? (summer ? 1 : 0) : (summer ? 2 : 1);
};
function atUTC(iso, hhmm, zone) {
  const [y, m, dd] = iso.split('-').map(Number), [h, mi] = hhmm.slice(0, 5).split(':').map(Number);
  return Date.UTC(y, m - 1, dd, h - utcOffset(zone, iso), mi);
}
function nowMs() {
  const real = new Date(), sim = todayISO();
  const hhmm = sessionStorage.getItem('europa27-simular-hora');
  if (sim === isoOf(real) && !hhmm) return real.getTime();
  const [y, m, dd] = sim.split('-').map(Number);
  const [h, mi] = hhmm ? hhmm.split(':').map(Number) : [real.getHours(), real.getMinutes()];
  return new Date(y, m - 1, dd, h, mi, real.getSeconds()).getTime();
}
function journeys() {
  return T.transportes.filter((m) => m.data && m.hora && m.dataChegada && m.horaChegada).map((m) => {
    const [a, b] = m.trecho.split('→').map((x) => x.trim());
    const legs = (m.trechos || []).filter((l) => l.de && l.para && l.data && l.sai && l.chega).map((l) => {
      const arrDate = /\+1/.test(l.chega) ? addDays(l.data, 1) : l.data;
      return { voo: l.voo, de: l.de.split(' ')[0], para: l.para.split(' ')[0], sai: l.sai,
        s: atUTC(l.data, l.sai, zoneOf(l.de)), e: atUTC(arrDate, l.chega, zoneOf(l.para)) };
    });
    return { m, a, b, dep: atUTC(m.data, m.hora, zoneOf(a)), arr: atUTC(m.dataChegada, m.horaChegada, zoneOf(b)), legs };
  });
}
const dur = (ms, secs) => {
  const sTot = Math.max(0, Math.floor(ms / 1000));
  const dd = Math.floor(sTot / 86400), h = Math.floor((sTot % 86400) / 3600), mi = Math.floor((sTot % 3600) / 60), se = sTot % 60;
  return [dd ? `${dd}d` : '', dd || h ? `${h}h` : '', `${String(mi).padStart(dd || h ? 2 : 1, '0')}min`, secs ? `${String(se).padStart(2, '0')}s` : ''].filter(Boolean).join(' ');
};
const localHM = (ms, zone, iso) => new Date(ms + utcOffset(zone, iso) * 3600e3).toISOString().slice(11, 16);
const activeJourney = (now) => journeys().find((j) => now >= j.dep - 30 * 3600e3 && now <= j.arr + 4 * 3600e3);
let liveTimer = null;
function tickLive() {
  const now = nowMs();
  const tk = $('#ticker');
  if (tk) {
    const first = journeys()[0];
    if (first && first.dep > now) tk.textContent = `⏱ ${dur(first.dep - now, true)} ${t('até a decolagem')}`;
  }
  const box = $('#live');
  if (!box) return;
  const j = activeJourney(now);
  if (!j) { box.hidden = true; return; }
  box.hidden = false;
  const icon = j.m.tipo === 'Voo' ? '✈️' : '🚆';
  const orig = cityName(j.a), dest = cityName(j.b), zb = zoneOf(j.b);
  let kicker, big, lines = [], pct = null;
  if (now < j.dep) {
    kicker = `⏳ ${t('Próxima partida')}`;
    big = `${t('Partida em')} ${dur(j.dep - now, true)}`;
    lines.push(t('Sai às {h} de {c}', { h: j.m.hora, c: orig }) + (j.m.companhia ? ` · ${esc(j.m.companhia)}` : ''));
    if (j.m.tipo === 'Voo' && j.dep - now < 8 * 3600e3) lines.push(t('Voo internacional: cheguem ao aeroporto 3 h antes. Passaportes e ETA à mão! 🛂'));
  } else if (now < j.arr) {
    pct = (now - j.dep) / (j.arr - j.dep);
    kicker = `<span class="rec"></span> ${t('Ao vivo')} · ${t('Em viagem')}`;
    big = t('Faltam {t}', { t: dur(j.arr - now, false) });
    const leg = j.legs.find((l) => now >= l.s && now <= l.e);
    const nextLeg = j.legs.find((l) => l.s > now);
    if (leg) lines.push(t('Agora: {v} {a} → {b}', { v: leg.voo, a: leg.de, b: leg.para }));
    else if (nextLeg) lines.push(t('Conexão em {c} · próximo voo {v} às {h}', { c: nextLeg.de, v: nextLeg.voo, h: nextLeg.sai }));
    lines.push(t('Chegada às {h} em {c} (hora local)', { h: j.m.horaChegada, c: dest }));
    lines.push(t('Agora em {c}: {h}', { c: dest, h: localHM(now, zb, j.m.dataChegada) }));
  } else {
    kicker = `🛬 ${t('Chegaram!')}`;
    big = t('Bem-vindos a {c}! Hora local: {h}', { c: dest, h: localHM(now, zb, j.m.dataChegada) });
  }
  box.innerHTML = `<div class="kicker">${kicker}</div><h3>${icon} ${esc(orig)} → ${esc(dest)}</h3><div class="livebig">${big}</div>
    ${pct != null ? `<div class="track"><div class="fill" style="width:${(pct * 100).toFixed(2)}%"></div>${j.m.tipo === 'Voo' ? `<svg class="pplane" style="left:${(pct * 100).toFixed(2)}%" viewBox="-14 -11 28 22"><path d="${PLANE}"/></svg>` : `<span class="pplane ptrain" style="left:${(pct * 100).toFixed(2)}%">🚄</span>`}</div>` : ''}
    ${lines.map((l) => `<p class="small muted">${l}</p>`).join('')}`;
}
/* Conversor de moeda: rápido, offline, com a taxa da planilha (efetiva = cotação + margem de câmbio). */
const CUR_SYM = { GBP: '£', EUR: '€', CHF: 'CHF', USD: 'US$', BRL: 'R$' };
const CUR_FLAG = { GBP: '🇬🇧', EUR: '🇪🇺', CHF: '🇨🇭', USD: '🇺🇸', BRL: '🇧🇷' };
function currencyOfToday() {
  const today = todayISO();
  const day = T.dias.find((x) => x.data === today);
  const st = day && day.estadia != null ? T.estadias[day.estadia] : T.estadias.find((x) => x.saida > today) || T.estadias[0];
  return (st && st.moeda) || 'EUR';
}
const numIn = (v) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
const money = (v, code) => {
  const n = v.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return code === 'CHF' ? `CHF ${n}` : `${CUR_SYM[code] || code} ${n}`;
};
/* Cotação do momento: baixada quando há internet e guardada no celular para usar offline. */
const LIVE_FX_KEY = 'europa27-cambio-ao-vivo';
const LIVE_CODES = ['EUR', 'GBP', 'CHF', 'USD'];
const loadLiveFx = () => { try { return JSON.parse(localStorage.getItem(LIVE_FX_KEY)); } catch (e) { return null; } };
let fxFetching = null;
function refreshRates(force) {
  const saved = loadLiveFx();
  if (!force && saved && Date.now() - saved.at < 2 * 3600e3) return Promise.resolve(saved);
  if (navigator.onLine === false) return Promise.resolve(saved);
  if (fxFetching) return fxFetching;
  const get = async (url) => {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 7000);
    try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(tm); }
  };
  const ok = (rt) => rt && LIVE_CODES.every((c) => rt[c] > 0);
  fxFetching = (async () => {
    let rates = null, date = null, src = null;
    try { // Banco Central Europeu (via frankfurter.dev)
      const j = await get(`https://api.frankfurter.dev/v1/latest?base=BRL&symbols=${LIVE_CODES.join(',')}`);
      if (ok(j.rates)) { rates = j.rates; date = j.date; src = 'BCE'; }
    } catch (e) { /* tenta o outro */ }
    if (!rates) {
      try {
        const j = await get('https://open.er-api.com/v6/latest/BRL');
        if (j.result === 'success' && ok(j.rates)) { rates = j.rates; date = new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10); src = 'ExchangeRate-API'; }
      } catch (e) { /* sem cotação nova */ }
    }
    if (!rates) return saved;
    const out = { at: Date.now(), date, src, brl: {} };
    LIVE_CODES.forEach((c) => { out.brl[c] = 1 / rates[c]; });
    localStorage.setItem(LIVE_FX_KEY, JSON.stringify(out));
    return out;
  })().finally(() => { fxFetching = null; });
  return fxFetching;
}
addEventListener('online', () => { if (T) refreshRates(); });
// valor de 1 unidade da moeda em reais: cotação do momento; sem nenhuma ainda, a da planilha (aproximada)
function brlPer(code, live) {
  if (live && live.brl[code]) return live.brl[code];
  const c = T.cambio.find((x) => x.moeda === code);
  return c ? c.cotacao : 1;
}
function fxNote(live, code, busy) {
  if (busy) return `⏳ ${t('Buscando a cotação do momento…')}`;
  const one = `1 ${CUR_SYM[code]} = ${rate(brlPer(code, live))}`;
  if (!live) return `⚠️ ${one} · ${t('Ainda sem a cotação do momento: valor aproximado da planilha. Abra com internet para atualizar.')}`;
  const when = new Date(live.at);
  const hhmm = `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
  const age = Math.floor((Date.now() - live.at) / 86400e3);
  const off = navigator.onLine === false ? `📴 ${t('Sem internet: usando a última cotação salva.')} ` : '';
  return `${off}${one} · ${t('Cotação de {d} ({s}), atualizada em {a} às {h}.', { d: fmtDay(live.date), s: live.src, a: fmtDay(isoOf(when)), h: hhmm })}${age >= 2 ? ' ' + t('({n} dias atrás)', { n: age }) : ''}`;
}

const convFab = () => `<button type="button" class="convfab" data-conv="" aria-label="${t('Conversor de moeda')}">💱</button>`;
function openConverter(code) {
  if (document.querySelector('.conv')) return;
  const rates = LIVE_CODES.map((moeda) => ({ moeda }));
  let live = loadLiveFx(), busy = false;
  let cur = rates.some((c) => c.moeda === code) ? code : currencyOfToday();
  let toBRL = true;
  const el = document.createElement('div');
  el.className = 'conv';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', t('Conversor de moeda'));
  el.innerHTML = `<div class="sheet">
      <div class="grab"></div>
      <div class="hd"><h3>💱 ${t('Conversor de moeda')}</h3><button type="button" class="x" aria-label="${t('Fechar')}">✕</button></div>
      <div class="curs">${rates.map((c) => `<button type="button" data-c="${c.moeda}">${CUR_FLAG[c.moeda] || ''} ${c.moeda}</button>`).join('')}</div>
      <div class="io">
        <label class="inp"><span class="sym"></span><input inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0"></label>
        <button type="button" class="swap" aria-label="${t('Inverter')}">⇅</button>
        <div class="out"><div class="res"></div><div class="pp"></div></div>
      </div>
      <div class="quick"></div>
      <p class="small muted note"></p>
      <button type="button" class="refresh">↻ ${t('Atualizar cotação')}</button>
    </div>`;
  document.body.appendChild(el);
  const inp = el.querySelector('input');
  const rateOf = () => ({ efetiva: brlPer(cur, live) });
  const render = () => {
    const r = rateOf();
    el.querySelectorAll('.curs button').forEach((b) => b.classList.toggle('on', b.dataset.c === cur));
    const from = toBRL ? cur : 'BRL', to = toBRL ? 'BRL' : cur;
    el.querySelector('.sym').textContent = CUR_SYM[from];
    const v = numIn(inp.value);
    const out = toBRL ? v * r.efetiva : v / r.efetiva;
    el.querySelector('.res').textContent = money(out, to);
    el.querySelector('.pp').textContent = v && T.viagem.viajantes > 1 ? `${t('por pessoa')}: ${money(out / T.viagem.viajantes, to)}` : '';
    const steps = toBRL ? [1, 5, 10, 20, 50, 100] : [10, 50, 100, 200, 500, 1000];
    el.querySelector('.quick').innerHTML = steps.map((q) => `<button type="button" data-q="${q}"><b>${money(q, from).replace(/[.,]00$/, '')}</b><span>${money(toBRL ? q * r.efetiva : q / r.efetiva, to)}</span></button>`).join('');
    el.querySelector('.note').textContent = fxNote(live, cur, busy);
    el.querySelector('.refresh').hidden = navigator.onLine === false;
  };
  const update = (force) => {
    busy = !live || force;
    render();
    refreshRates(force).then((r) => { live = r || live; busy = false; if (el.isConnected) render(); });
  };
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('.x')) return close();
    const c = e.target.closest('[data-c]');
    if (c) { cur = c.dataset.c; FX.play('tap'); render(); return; }
    const q = e.target.closest('[data-q]');
    if (q) { inp.value = q.dataset.q; FX.play('tap'); render(); return; }
    if (e.target.closest('.refresh')) { FX.play('tap'); update(true); return; }
    if (e.target.closest('.swap')) {
      const v = numIn(inp.value), r = rateOf().efetiva;
      toBRL = !toBRL;
      if (v) inp.value = (toBRL ? v / r : v * r).toFixed(2).replace('.', LANG === 'en' ? '.' : ',');
      FX.play('swish'); render();
    }
  });
  inp.addEventListener('input', render);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  update(false);
  setTimeout(() => inp.focus({ preventScroll: true }), 250);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-conv]');
  if (b) { e.preventDefault(); openConverter(b.dataset.conv); }
});

/* Relógio duplo: aqui × Brasil, com fusos reais (horário de verão europeu incluso) e a melhor hora para ligar. */
const CITY_TZ = { london: 'Europe/London', amsterdam: 'Europe/Amsterdam', paris: 'Europe/Paris', interlaken: 'Europe/Zurich', zurich: 'Europe/Zurich' };
const HOME_TZ = 'America/Sao_Paulo';
const tzFmt = {};
function zoned(ms, tz) {
  const f = tzFmt[tz] || (tzFmt[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }));
  const o = {};
  f.formatToParts(new Date(ms)).forEach((x) => { o[x.type] = x.value; });
  return { iso: `${o.year}-${o.month}-${o.day}`, h: +o.hour % 24, m: +o.minute, s: +o.second };
}
function clockPlaces() {
  const today = todayISO();
  if (today > T.viagem.fim) return null;
  const day = T.dias.find((x) => x.data === today);
  const inTrip = day && day.estadia != null;
  const st = inTrip ? T.estadias[day.estadia] : T.estadias.find((x) => x.chegada >= today) || T.estadias[T.estadias.length - 1];
  const tz = CITY_TZ[FX.sceneKey(st.cidade)] || 'Europe/Paris';
  const europe = { tz, name: cityName(st.cidade), flag: flagOf(st.pais) };
  const home = { tz: HOME_TZ, name: 'Curitiba', flag: '🇧🇷' };
  return inTrip ? { here: europe, there: home, inTrip, day } : { here: home, there: europe, inTrip, day };
}
const clockSvg = (cls) => `<svg class="aclock ${cls}" viewBox="-50 -50 100 100" aria-hidden="true">
  <circle class="face" r="46"/>${Array.from({ length: 12 }, (_, i) => `<line class="tk${i % 3 ? '' : ' big'}" x1="0" y1="-40" x2="0" y2="${i % 3 ? -36 : -33}" transform="rotate(${i * 30})"/>`).join('')}
  <line class="hh" x1="0" y1="6" x2="0" y2="-22"/><line class="mh" x1="0" y1="8" x2="0" y2="-33"/><line class="sh" x1="0" y1="10" x2="0" y2="-37"/><circle class="pin" r="2.6"/></svg>`;
// melhor hora para ligar: no Brasil entre 8h e 22h, aí entre 7h e 23h, e fora dos passeios da agenda
function callWindow(nowMs_, here, there, day) {
  const busy = (z) => {
    if (!day || z.iso !== day.data) return false;
    const mm = z.h * 60 + z.m;
    return day.agenda.map((i) => T.agenda[i]).some((a) => a.inicio && mm >= hmMin(a.inicio) && mm < hmMin(a.fim || a.inicio) + (a.fim ? 0 : 60));
  };
  const good = (ms) => {
    const a = zoned(ms, here.tz), b = zoned(ms, there.tz);
    const home = here.tz === HOME_TZ ? a : b, away = here.tz === HOME_TZ ? b : a;
    return home.h >= 8 && home.h < 22 && away.h >= 7 && away.h < 23 && !busy(away);
  };
  const step = 15 * 60e3;
  const t0 = Math.ceil(nowMs_ / step) * step;
  if (good(nowMs_)) {
    let end = t0;
    while (good(end) && end - nowMs_ < 16 * 3600e3) end += step;
    return { now: true, end };
  }
  for (let ms = t0; ms - nowMs_ < 30 * 3600e3; ms += step) {
    if (good(ms)) {
      let end = ms;
      while (good(end) && end - ms < 16 * 3600e3) end += step;
      return { now: false, start: ms, end };
    }
  }
  return null;
}
let clockKey = '';
function tickClocks() {
  const box = $('#clocks');
  if (!box) return;
  const pl = clockPlaces();
  if (!pl) { box.hidden = true; return; }
  const ms = nowMs();
  const a = zoned(ms, pl.here.tz), b = zoned(ms, pl.there.tz);
  const hm = (z) => `${String(z.h).padStart(2, '0')}:${String(z.m).padStart(2, '0')}`;
  const key = `${pl.here.tz}|${pl.there.tz}|${LANG}|${todayISO()}`;
  if (key !== clockKey) {
    clockKey = key;
    box.hidden = false;
    box.innerHTML = `<div class="kicker"><span>🕐 ${t('Relógios')}</span><span class="diff"></span></div>
      <div class="pair">
        <div class="clk here">${clockSvg('a')}<div class="lbl">${pl.here.flag} ${pl.inTrip ? t('Aqui') : t('Em casa')} · ${esc(pl.here.name)}</div><div class="dig a"></div><div class="dn a"></div></div>
        <div class="clk there">${clockSvg('b')}<div class="lbl">${pl.there.flag} ${pl.inTrip ? t('Em casa') : t('Lá')} · ${esc(pl.there.name)}</div><div class="dig b"></div><div class="dn b"></div></div>
      </div>
      <div class="call"></div>`;
  }
  const set = (cls, z) => {
    const svg = box.querySelector(`.aclock.${cls}`);
    svg.querySelector('.hh').setAttribute('transform', `rotate(${(z.h % 12) * 30 + z.m * 0.5})`);
    svg.querySelector('.mh').setAttribute('transform', `rotate(${z.m * 6 + z.s * 0.1})`);
    svg.querySelector('.sh').setAttribute('transform', `rotate(${z.s * 6})`);
    svg.classList.toggle('night', z.h < 6 || z.h >= 20);
    box.querySelector(`.dig.${cls}`).textContent = hm(z);
    const dayDiff = z.iso === a.iso ? '' : z.iso > a.iso ? ` · ${t('amanhã')}` : ` · ${t('ontem')}`;
    box.querySelector(`.dn.${cls}`).textContent = (z.h < 6 ? `😴 ${t('madrugada')}` : z.h < 12 ? `☀️ ${t('manhã')}` : z.h < 18 ? `🌤️ ${t('tarde')}` : `🌙 ${t('noite')}`) + dayDiff;
  };
  set('a', a); set('b', b);
  const off = Math.round(((b.h * 60 + b.m) - (a.h * 60 + a.m) + (b.iso > a.iso ? 1440 : b.iso < a.iso ? -1440 : 0)) / 60);
  box.querySelector('.diff').textContent = t('{n} h de diferença', { n: Math.abs(off) });
  box.querySelector('.call').hidden = !pl.inTrip;
  if (pl.inTrip && (a.s === 0 || !box.querySelector('.call').textContent)) {
    const w = callWindow(nowMs(), pl.here, pl.there, pl.inTrip ? pl.day : null);
    const tHere = (x) => hm(zoned(x, pl.here.tz)), tThere = (x) => hm(zoned(x, pl.there.tz));
    const famTz = pl.here.tz === HOME_TZ ? pl.here : pl.there;
    box.querySelector('.call').innerHTML = !w ? `📞 ${t('Sem um bom horário para ligar nas próximas horas.')}`
      : w.now ? `📞 <b>${t('Bom momento para ligar!')}</b> ${t('até {h} (aí)', { h: tHere(w.end) })} · ${t('em {c}: {h}', { c: famTz.name, h: tThere(ms) })}`
        : `📞 ${t('Melhor hora para ligar')}: <b>${tHere(w.start)}–${tHere(w.end)}</b> ${t('(aí)')} · ${t('{a}–{b} em {c}', { a: tThere(w.start), b: tThere(w.end), c: famTz.name })}`;
  }
}

/* Card "Agora": o que está acontecendo e o que vem a seguir, pelo relógio do celular. */
const hmMin = (s) => { const [h, m] = String(s).slice(0, 5).split(':').map(Number); return h * 60 + (m || 0); };
const inMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);
function agoraItems(now) {
  const today = todayISO();
  const idx = T.dias.findIndex((x) => x.data === today);
  if (idx < 0) return null;
  const day = T.dias[idx], tom = T.dias[idx + 1];
  const mins = now.getHours() * 60 + now.getMinutes();
  const items = [];
  const acts = day.agenda.map((i) => T.agenda[i]).filter((a) => a.inicio).sort((a, b) => hmMin(a.inicio) - hmMin(b.inicio));
  const endOf = (a) => hmMin(a.fim || a.inicio) + (a.fim ? 0 : 60);
  const cur = acts.find((a) => hmMin(a.inicio) <= mins && mins < endOf(a));
  const next = acts.find((a) => hmMin(a.inicio) > mins);
  const go = (a) => (a.endereco ? mapsUrl(a.endereco + ', ' + (a.cidade || '')) : null);
  const late = mins >= 23 * 60 || mins < 5 * 60;

  // depois do check-in do dia, o trem já ficou para trás
  const arrived = day.checkin != null && mins >= hmMin(T.estadias[day.checkin].checkin || '15:00');
  const tzCity = (c) => CITY_TZ[FX.sceneKey(c)] || HOME_TZ;
  const minsIn = (c) => { const z = zoned(nowMs(), tzCity(c)); return z.h * 60 + z.m; };
  const timed = day.transportes.map((i) => T.transportes[i]).filter((m) => m.hora && m.tipo !== 'Voo');
  if (late && !cur) items.push({ pr: 0, icon: '😴', title: t('Hora de descansar'), sub: t('Amanhã tem mais Europa!') });
  if (day.checkout != null && day.checkout !== day.estadia) {
    const st = T.estadias[day.checkout], co = hmMin(st.checkout || '11:00');
    const trainFirst = day.transportes.map((i) => T.transportes[i]).some((m) => m.hora && hmMin(m.hora) < co);
    if (mins < co && !trainFirst) items.push({ pr: co - mins <= 90 ? 1 : 3, icon: '🧳', tone: co - mins <= 60 ? 'warn' : '', title: t('Check-out até {h}', { h: st.checkout || '11:00' }),
      sub: `${t('faltam {t}', { t: inMin(co - mins) })} · ${esc(st.hotel || cityName(st.cidade))}` });
  }
  timed.forEach((m) => {
    const [a, b] = m.trecho.split('→').map((x) => x.trim());
    const mA = minsIn(a), dep = hmMin(m.hora);
    if (mA < dep) {
      const left = dep - mA, cut = m.chegarAte ? hmMin(m.chegarAte) : dep - 30;
      items.push({ pr: left <= 180 ? 0 : 2, icon: '🚆', tone: left <= 90 ? 'warn' : '',
        title: t('Trem às {h}: {r}', { h: m.hora, r: route(m.trecho) }),
        sub: `${t('faltam {t}', { t: inMin(left) })}${mA < cut ? ' · ' + t('cheguem até {h}', { h: m.chegarAte || '' }) : ''}${m.companhia ? ' · ' + esc(m.companhia) : ''}`,
        href: '#/reservas/transportes', label: t('🎫 Ver bilhetes'), internal: true });
    } else if (m.horaChegada && minsIn(b) < hmMin(m.horaChegada)) {
      items.push({ pr: 0, icon: '🚄', tone: 'now', title: t('Em viagem: {r}', { r: route(m.trecho) }),
        sub: t('chegada às {h} (hora local)', { h: m.horaChegada }) + (m.troca && mA < hmMin(m.troca.hora) ? ' · ' + t('troca de trem em {c} às {h}', { c: esc(d(m.troca.cidade)), h: m.troca.hora }) : ''), pct: (mA - dep) / Math.max(1, hmMin(m.horaChegada) - (minsIn(b) - mA) - dep) });
    }
  });
  day.transportes.map((i) => T.transportes[i]).filter((m) => !m.hora && !arrived && mins < 20 * 60).forEach((m) => items.push({
    pr: 2, icon: '🚆', title: t('Hoje tem trem: {r}', { r: route(m.trecho) }), sub: t('Confiram o horário no bilhete.'), href: '#/reservas/transportes', label: t('🎫 Ver bilhetes'), internal: true }));
  if (cur) {
    const a0 = hmMin(cur.inicio), a1 = endOf(cur);
    items.push({ pr: 0, icon: '▶️', tone: 'now', title: esc(d(cur.atividade)), pct: (mins - a0) / Math.max(1, a1 - a0),
      sub: t('até {h} · faltam {t}', { h: cur.fim || '', t: inMin(a1 - mins) }), href: go(cur), label: t('📍 Como chegar') });
  }
  if (day.checkin != null) {
    const st = T.estadias[day.checkin], ci = hmMin(st.checkin || '15:00');
    const where = st.gps ? `${st.gps[0]},${st.gps[1]}` : [st.hotel, st.endereco, cityName(st.cidade)].filter(Boolean).join(', ');
    if (mins < ci) items.push({ pr: 4, icon: '🏨', title: t('Check-in a partir das {h}', { h: st.checkin || '15:00' }),
      sub: `${t('em {t}', { t: inMin(ci - mins) })} · ${esc(st.hotel || '')}` });
    else if (mins < 22 * 60) items.push({ pr: 4, icon: '🏨', title: t('Check-in liberado ✅'), sub: esc(st.hotel || ''), href: mapsUrl(where), label: t('📍 Ir para o hotel') });
  }
  if (next && !late) {
    items.push({ pr: 1, icon: '⏭️', title: t('Próximo: {a}', { a: esc(d(next.atividade)) }),
      sub: `${t('às {h} · em {t}', { h: next.inicio, t: inMin(hmMin(next.inicio) - mins) })}${next.reservar === 'Sim' ? ' · ' + t('🎟️ precisa de reserva') : ''}`,
      href: go(next), label: t('📍 Como chegar') });
  }
  if (!cur && !next && acts.length && !late) items.push({ pr: 1, icon: '🌙', title: t('Programação de hoje concluída!'), sub: t('Aproveitem a noite ✨') });
  if (!acts.length && !items.length) items.push({ pr: 1, icon: '🗺️', title: t('Dia livre'), sub: t('Explorem sem pressa e anotem as descobertas.') });

  if (tom && mins >= 18 * 60) {
    if (tom.checkout != null && tom.checkout !== tom.estadia) {
      const st = T.estadias[tom.checkout];
      items.push({ pr: 5, icon: '🧳', title: t('Amanhã: check-out até {h}', { h: st.checkout || '11:00' }), sub: t('Deixem as malas quase prontas hoje à noite.') });
    }
    tom.transportes.map((i) => T.transportes[i]).forEach((m) => items.push(m.hora && m.tipo === 'Voo'
      ? { pr: 2, icon: '✈️', title: t('Amanhã: voo às {h}', { h: m.hora }), sub: t('Despertador cedo ⏰ e cheguem 3 h antes.') }
      : m.hora ? { pr: 2, icon: '🚆', title: t('Amanhã: trem às {h}', { h: m.hora }), sub: `${esc(route(m.trecho))}${m.chegarAte ? ' · ' + t('cheguem até {h}', { h: m.chegarAte }) : ''}` }
      : { pr: 5, icon: '🚆', title: t('Amanhã: trem {r}', { r: route(m.trecho) }), sub: t('Confiram o horário no bilhete.') }));
    const first = tom.agenda.map((i) => T.agenda[i]).filter((a) => a.inicio).sort((a, b) => hmMin(a.inicio) - hmMin(b.inicio))[0];
    if (first) items.push({ pr: 6, icon: '🌅', title: t('Amanhã começa às {h}', { h: first.inicio }), sub: esc(d(first.atividade)) });
  }
  return items.map((it, i) => ({ ...it, i })).sort((a, b) => a.pr - b.pr || a.i - b.i).slice(0, 4);
}
let agoraKey = '';
function tickAgora() {
  const box = $('#agora');
  if (!box) return;
  // hora da cidade onde vocês estão (mesmo que o fuso do celular não tenha mudado)
  const dd = T.dias.find((x) => x.data === todayISO());
  let tz = dd && dd.estadia != null ? CITY_TZ[FX.sceneKey(T.estadias[dd.estadia].cidade)] : null;
  // dia de trem/voo: até chegar, vale a hora da cidade de partida
  const trip = dd && dd.transportes.map((i) => T.transportes[i]).find((m) => m.hora && m.horaChegada && m.dataChegada === dd.data);
  if (trip) {
    const [a, b] = trip.trecho.split('→').map((x) => x.trim());
    const zb = zoned(nowMs(), CITY_TZ[FX.sceneKey(b)] || HOME_TZ);
    if (zb.h * 60 + zb.m < hmMin(trip.horaChegada)) tz = CITY_TZ[FX.sceneKey(a)] || tz;
  }
  const z = tz ? zoned(nowMs(), tz) : null;
  const now = z ? { getHours: () => z.h, getMinutes: () => z.m } : new Date(nowMs());
  const key = `${todayISO()} ${now.getHours()}:${now.getMinutes()} ${LANG}`;
  if (key === agoraKey) return;
  agoraKey = key;
  const items = agoraItems(now);
  if (!items || !items.length) { box.hidden = true; return; }
  const h = now.getHours();
  const hello = h < 5 ? t('Boa noite') : h < 12 ? t('Bom dia') : h < 18 ? t('Boa tarde') : t('Boa noite');
  const hhmm = `${String(h).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  box.hidden = false;
  box.innerHTML = `<div class="kicker"><span>🕐 ${t('Agora')} · ${hhmm}</span><span>${hello}!</span></div>
    ${items.map((it, i) => `<div class="ag${i === 0 ? ' first' : ''}${it.tone ? ' ' + it.tone : ''}">
      <div class="ic">${it.icon}</div>
      <div class="tx"><div class="tt">${it.title}</div><div class="sb">${it.sub || ''}</div>
        ${it.pct != null ? `<div class="bar"><i style="width:${Math.round(Math.min(1, it.pct) * 100)}%"></i></div>` : ''}
        ${it.href ? `<a class="lnk" href="${it.href}"${it.internal ? '' : ' target="_blank" rel="noopener"'}>${it.label}</a>` : ''}</div>
    </div>`).join('')}`;
}

function startLive() {
  clearInterval(liveTimer);
  agoraKey = ''; clockKey = '';
  tickLive(); tickAgora(); tickClocks();
  liveTimer = setInterval(() => { tickLive(); tickAgora(); tickClocks(); }, 1000);
}

/* =========================================================
   Telas
   ========================================================= */
function viewHoje() {
  const today = todayISO();
  const { inicio, fim } = T.viagem;
  const cities = T.estadias.map((s) => cityName(s.cidade));
  const sim = today !== isoOf(new Date())
    ? `<p class="notice">${t('Prévia: mostrando o app como se hoje fosse {d}.', { d: fmtDayWeek(today) })} <a href="#/mais">${t('Alterar em Mais')}</a></p>` : '';

  if (today < inicio) {
    const left = diffDays(today, inicio);
    const pending = T.checklist.filter((c) => c.status !== 'Feito');
    const dica = T.dicas && T.dicas[today] ? d(T.dicas[today]) : t('Faltam {n} dias e eu já estou contando junto com vocês! 🐶', { n: left });
    return {
      title: 'Europa 2027', tab: 'hoje',
      html: `${sim}
      <section class="hero">${FX.scene('home')}
        <div class="kicker">${t('Faltam')}</div>
        <div class="big">${flipNum(left)}</div>
        <div class="sub">${t(left === 1 ? 'dia para a viagem' : 'dias para a viagem')}</div>
        <div class="ticker" id="ticker"></div>
        <div class="route">Curitiba <span class="arrow">→</span> ${cities.map(esc).join(' <span class="arrow">→</span> ')} <span class="arrow">→</span> Curitiba</div>
        <div class="meta">
          <span class="pill">${fmtDayWeek(inicio)} – ${fmtDayWeek(fim)}</span>
          <span class="pill">${t('{n} dias', { n: T.dias.length })}</span>
          <span class="pill">${t('{n} cidades', { n: cities.length })}</span>
        </div>
      </section>
      <section class="card live" id="live" hidden></section>
      <section class="card clocks" id="clocks" hidden></section>
      ${convFab()}
      ${buddyCard(dica, 'Dica do dia do copiloto')}
      <div class="section"><h2>${t('Primeiro dia')}</h2>
        <a class="card" href="#/dia/${inicio}">
          <div class="kicker"><span>${t('Dia {n}', { n: 1 })} · ${fmtDayWeek(inicio)}</span><span class="chev">›</span></div>
          <h3>${esc(route(T.dias[0].titulo))}</h3>
          <p class="small muted">${t('Ver deslocamento e detalhes')}</p>
        </a>
      </div>
      ${pending.length ? `<div class="section"><h2>${t('Antes de viajar')}</h2>
        <a class="card" href="#/checklist">
          <div class="kicker"><span>✅ ${t('Checklist')}</span><span class="chev">›</span></div>
          <h3>${plural(pending.length, '{n} tarefa pendente', '{n} tarefas pendentes')}</h3>
          <p class="small muted">${t('Próxima: {t}', { t: esc(d(pending[0].tarefa)) })}${pending[0].limite ? ` · ${t('até {d}', { d: fmtDay(pending[0].limite) })}` : ''}</p>
        </a></div>` : ''}`,
      after: () => { startLive(); animateHoje(); },
    };
  }
  if (today > fim) {
    return {
      title: 'Europa 2027', tab: 'hoje',
      html: `${sim}
      <section class="hero">${FX.scene('home')}<div class="kicker">${t('Viagem concluída')}</div><h2>${t('Bem-vindos de volta!')}</h2>
      <div class="sub">${fmtDayWeek(inicio)} – ${fmtDayWeek(fim)} · ${t('{n} cidades', { n: cities.length })}</div></section>
      ${buddyCard(t('Que viagem! Agora é hora de relembrar tudo no diário. Eu quero ouvir cada história! 🐶'))}
      <div class="section"><a class="btn primary block" href="#/notas">${t('Ver o diário da viagem')}</a></div>`,
      after: () => { startLive(); animateHoje(); },
    };
  }
  const day = T.dias.find((x) => x.data === today);
  const kicker = `<span class="flipline">${t('Dia {n} de {t}', { n: flipNum(day.n), t: flipNum(T.dias.length) })}</span>`;
  const bind = bindDayNote(day);
  return {
    title: t('Hoje'), tab: 'hoje', html: sim + dayHero(day, kicker) + '<section class="card live" id="live" hidden></section><section class="card agora" id="agora" hidden></section><section class="card clocks" id="clocks" hidden></section>' + convFab() + buddyCard(buddyLineForDay(day)) + dayBody(day),
    after: () => { bind(); startLive(); animateHoje(); },
  };
}

function viewRoteiro() {
  const today = todayISO();
  const notes = loadNotes().dias;
  const groups = [];
  T.dias.forEach((x) => {
    const key = x.estadia != null ? 's' + x.estadia : 't' + x.n;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) { g = { key, days: [] }; groups.push(g); }
    g.days.push(x);
  });
  const html = groups.map((g) => {
    const first = g.days[0];
    let head;
    if (first.estadia != null) {
      const s = T.estadias[first.estadia];
      head = `<div class="group-head"><h3>${esc(cityName(s.cidade))}</h3>
        <div class="muted">${esc(d(s.pais))} · ${fmtDay(s.chegada)} – ${fmtDay(s.saida)} · ${plural(s.noites, '{n} noite', '{n} noites')}</div></div>`;
    } else {
      head = `<div class="group-head"><h3>${t('Em trânsito')}</h3></div>`;
    }
    const rows = g.days.map((x) => {
      const dt = toDate(x.data);
      const icons = [
        ...x.transportes.map((i) => ({ Voo: '✈️', Trem: '🚆' }[T.transportes[i].tipo] || '🧭')),
        x.agenda.length ? '🎟️' : '',
        (notes[x.data] || '').trim() ? '📝' : '',
      ].join('');
      const sub = x.transportes.length
        ? x.transportes.map((i) => route(T.transportes[i].trecho)).join(' · ')
        : (x.agenda.length ? plural(x.agenda.length, '{n} atividade', '{n} atividades') : t('Dia livre'));
      return `<a class="row${x.data === today ? ' today' : ''}" href="#/dia/${x.data}">
        <div class="date"><b>${dt.getDate()}</b><span>${weekday(x.data)}</span></div>
        <div class="body"><div class="t">${t('Dia {n}', { n: x.n })}${x.data === today ? t(' · hoje') : ''}</div><div class="s">${esc(sub)}</div></div>
        <div class="icons">${icons}</div><div class="chev">›</div></a>`;
    }).join('');
    return `<div class="group">${head}${rows}</div>`;
  }).join('');
  return { title: t('Roteiro'), tab: 'roteiro', html: `${tripProgress(today)}<div class="stack">${html}</div>` };
}

function viewDia(iso) {
  const idx = T.dias.findIndex((x) => x.data === iso);
  if (idx < 0) return viewRoteiro();
  const day = T.dias[idx];
  const prev = T.dias[idx - 1], next = T.dias[idx + 1];
  const nav = `<div class="daynav">
    <a class="btn" href="#/dia/${prev ? prev.data : ''}" aria-disabled="${!prev}">‹ ${prev ? t('Dia {n}', { n: prev.n }) : ''}</a>
    <a class="btn" href="#/dia/${next ? next.data : ''}" aria-disabled="${!next}">${next ? t('Dia {n}', { n: next.n }) : ''} ›</a></div>`;
  return {
    title: `${t('Dia {n}', { n: day.n })} · ${fmtDayWeek(day.data)}`, tab: 'roteiro', back: '#/roteiro',
    html: dayHero(day) + nav + dayBody(day), after: bindDayNote(day),
  };
}

function viewReservas(kind) {
  const isMoves = kind === 'transportes';
  const items = isMoves ? T.transportes : T.estadias;
  const fields = isMoves ? ['hora', 'origem', 'destino', 'companhia', 'codigo'] : ['hotel', 'endereco', 'codigo'];
  const gaps = items.reduce((n, it) => n + fields.filter((f) => !it[f]).length, 0);
  return {
    title: t('Reservas'), tab: 'reservas',
    html: `
    <nav class="seg">
      <a href="#/reservas" class="${isMoves ? '' : 'active'}">${t('🏨 Hospedagens')}</a>
      <a href="#/reservas/transportes" class="${isMoves ? 'active' : ''}">${t('🚆 Transportes')}</a>
    </nav>
    ${gaps ? `<p class="notice" style="margin-top:12px">${plural(gaps, '{n} informação ainda falta na planilha (nomes, endereços, horários ou códigos).', '{n} informações ainda faltam na planilha (nomes, endereços, horários ou códigos).')}</p>` : ''}
    <div class="stack" style="margin-top:12px">
      ${isMoves ? T.transportes.map(moveCard).join('') : T.estadias.map((s) => stayCard(s)).join('')}
    </div>`,
  };
}

function viewNotas() {
  const n = loadNotes();
  const gerais = [...n.gerais].sort((a, b) => b.atualizada.localeCompare(a.atualizada));
  const diario = T.dias.filter((x) => (n.dias[x.data] || '').trim());
  return {
    title: t('Notas'), tab: 'notas',
    html: `
    <div class="actions" style="margin-top:0">
      <a class="btn primary" href="#/nota/nova">${t('＋ Nova nota')}</a>
      <button class="btn" type="button" id="export">${t('⇪ Exportar tudo')}</button>
    </div>
    <p class="small muted">${t('As notas ficam guardadas só neste celular. Use “Exportar tudo” de vez em quando para ter uma cópia.')}</p>
    <div class="section"><h2>${t('Notas gerais')}</h2>
      ${gerais.length ? `<div class="stack">${gerais.map((g) => `
        <article class="card">
          <div class="kicker"><span>${new Date(g.atualizada).toLocaleString(locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>
          <div class="note-text">${esc(g.texto)}</div>
          <div class="actions">
            <a class="btn" href="#/nota/${g.id}">${t('Editar')}</a>
            <button class="btn" type="button" data-share="${g.id}">${t('Compartilhar')}</button>
          </div>
        </article>`).join('')}</div>` : `<div class="card empty">${t('Nenhuma nota ainda.')}</div>`}
    </div>
    <div class="section"><h2>${t('Diário (notas por dia)')}</h2>
      ${diario.length ? `<div class="group">${diario.map((x) => `
        <a class="row" href="#/dia/${x.data}">
          <div class="date"><b>${toDate(x.data).getDate()}</b><span>${weekday(x.data)}</span></div>
          <div class="body"><div class="t">${t('Dia {n}', { n: x.n })} · ${esc(route(x.titulo))}</div>
          <div class="s">${esc(n.dias[x.data].trim().slice(0, 90))}${n.dias[x.data].trim().length > 90 ? '…' : ''}</div></div>
          <div class="chev">›</div></a>`).join('')}</div>`
        : `<div class="card empty">${t('Abra um dia no Roteiro para escrever a nota daquele dia.')}</div>`}
    </div>`,
    after: () => {
      $('#export').addEventListener('click', () => shareText(t('Notas — Europa 2027'), exportText()));
      document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => {
        const g = loadNotes().gerais.find((x) => x.id === b.dataset.share);
        if (g) shareText(t('Nota — Europa 2027'), g.texto);
      }));
    },
  };
}

function viewNota(id) {
  const isNew = id === 'nova';
  const note = isNew ? null : loadNotes().gerais.find((g) => g.id === id);
  if (!isNew && !note) return viewNotas();
  return {
    title: isNew ? t('Nova nota') : t('Editar nota'), tab: 'notas', back: '#/notas',
    html: `
    <div class="card">
      <textarea id="notetext" style="min-height:220px" placeholder="${esc(t('Escreva sua nota…'))}">${esc(note ? note.texto : '')}</textarea>
      <div class="actions">
        <button class="btn primary" type="button" id="save">${t('Salvar')}</button>
        ${isNew ? '' : `<button class="btn danger" type="button" id="del">${t('Apagar')}</button>`}
      </div>
    </div>`,
    after: () => {
      const ta = $('#notetext');
      ta.focus();
      $('#save').addEventListener('click', () => {
        const text = ta.value.trim();
        const n = loadNotes();
        const now = new Date().toISOString();
        if (isNew) {
          if (text) n.gerais.push({ id: Date.now().toString(36), texto: text, criada: now, atualizada: now });
        } else {
          const g = n.gerais.find((x) => x.id === id);
          if (text) { g.texto = text; g.atualizada = now; } else n.gerais = n.gerais.filter((x) => x.id !== id);
        }
        saveNotes(n);
        toast(t('Nota salva'));
        location.hash = '#/notas';
      });
      const del = $('#del');
      if (del) del.addEventListener('click', () => {
        if (!confirm(t('Apagar esta nota? Não dá para desfazer.'))) return;
        const n = loadNotes();
        n.gerais = n.gerais.filter((x) => x.id !== id);
        saveNotes(n);
        toast(t('Nota apagada'));
        location.hash = '#/notas';
      });
    },
  };
}

function viewMais() {
  const real = isoOf(new Date());
  const options = [`<option value="">${t('Data real ({d})', { d: fmtDay(real) })}</option>`,
    `<option value="${T.dias[0].data.slice(0, 8)}01">${t('Antes da viagem')}</option>`,
    ...T.dias.map((x) => `<option value="${x.data}">${t('Dia {n}', { n: x.n })} · ${fmtDayWeek(x.data)} · ${esc(route(x.titulo))}</option>`)];
  const link = (href, icon, title, sub) => `<a class="row" href="${href}"><div class="date" style="font-size:22px">${icon}</div>
    <div class="body"><div class="t">${t(title)}</div><div class="s">${t(sub)}</div></div><div class="chev">›</div></a>`;
  return {
    title: t('Mais'), tab: 'mais',
    html: `
    ${T.foto ? `<section class="team">
      <img src="${T.foto}" alt="${esc(t('Desenho de vocês dois com o beagle'))}">
      <div><div class="team-title">${t('Equipe Europa 27')}</div>
      <div class="muted small">${t('2 viajantes + 1 copiloto de quatro patas')}</div></div>
    </section>` : ''}
    <div class="section" style="margin-top:0"><h2>Idioma · Language</h2>${langSwitch()}</div>
    <div class="group" style="margin-top:20px">
      ${link('#/orcamento', '💰', 'Orçamento', 'Planejado por categoria e por cidade, câmbio')}
      ${link('#/checklist', '✅', 'Checklist', 'Tarefas antes da viagem')}
      ${link('#/uteis', '🆘', 'Informações úteis', 'Emergência, fuso horário, tomadas')}
      ${link('#', '💱', 'Conversor de moeda', 'Cotação do momento, guardada para usar sem internet').replace('<a class="row"', '<a class="row" data-conv=""')}
      ${link('#/documentos', '📄', 'Documentos', 'Reservas, passagens e ETA')}
      ${link('#/passaporte', '🛂', 'Passaporte de carimbos', 'Os carimbos de cada cidade da viagem')}
    </div>
    <div class="section"><h2>${t('Tema')}</h2>
      <nav class="seg"><a href="#" data-tema="classico" class="${localStorage.getItem(THEME_KEY) === 'neon' ? '' : 'active'}">🗺️ ${t('Clássico')}</a><a href="#" data-tema="neon" class="${localStorage.getItem(THEME_KEY) === 'neon' ? 'active' : ''}">🌴 Neon Sunset</a></nav>
      <div class="small muted" style="margin:8px 4px 0">${t('O tema fica salvo só neste celular. O Clássico é o padrão.')}</div>
    </div>
    <div class="section"><h2>${t('Som e efeitos')}</h2>
      <nav class="seg"><a href="#" data-som="on" class="${FX.soundOn() ? 'active' : ''}">🔊 ${t('Som ligado')}</a><a href="#" data-som="off" class="${FX.soundOn() ? '' : 'active'}">🔇 ${t('Som desligado')}</a></nav>
      <div class="card" style="margin-top:10px">
        <div class="small">${t('Toque para ouvir os sons da viagem:')}</div>
        <div class="chips">${[['london', '🎡', cityName('Londres')], ['amsterdam', '🌷', cityName('Amsterdã')], ['paris', '🗼', 'Paris'], ['interlaken', '🏔️', 'Interlaken'],
          ['zurich', '⛵', cityName('Zurique')], ['takeoff', '✈️', t('Embarque')], ['woof', '🐶', t('Copiloto')], ['jingle', '🎄', t('Natal')], ['boom', '🎆', t('Fogos')]]
          .map(([k, i, n]) => `<button type="button" class="chip" data-play="${k}">${i} ${esc(n)}</button>`).join('')}</div>
        <div class="small muted" style="margin-top:8px">${t('Os sons são criados pelo próprio app, sem internet.')} ${t('Dica: toque 5 vezes rápido no desenho do copiloto. 🤫')} ${t('Sacuda o celular e veja o que acontece. 📳')}</div>
        ${needsMotionPermission() ? `<button class="btn block" type="button" id="motion" style="margin-top:10px">${t('📳 Ativar “sacudir” no iPhone')}</button>` : ''}
      </div>
    </div>
    <div class="section"><h2>${t('Prévia')}</h2>
      <div class="card">
        <div class="small">${t('Ver a tela “Hoje” como se fosse um dia da viagem:')}</div>
        <select id="sim">${options.join('')}</select>
      </div>
    </div>
    <p class="small muted" style="margin-top:20px;text-align:center">${t('Dados da planilha “{p}”', { p: esc(T.planilha) })}<br>${t('atualizados em {d}', { d: esc(T.geradoEm) })}</p>
    <div style="text-align:center"><button class="btn" type="button" id="forget">${t('🔒 Esquecer senha neste celular')}</button></div>`,
    after: () => {
      bindLangSwitch();
      $('#forget').addEventListener('click', forgetKey);
      document.querySelectorAll('#view [data-tema]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const th = a.dataset.tema;
        if (th === 'neon') localStorage.setItem(THEME_KEY, 'neon'); else localStorage.removeItem(THEME_KEY);
        document.documentElement.classList.add('theme-swap');
        applyTheme(th);
        setTimeout(() => document.documentElement.classList.remove('theme-swap'), 700);
        document.querySelectorAll('#view [data-tema]').forEach((b) => b.classList.toggle('active', b === a));
        FX.play(th === 'neon' ? 'sparkle' : 'chime');
        if (th === 'neon') FX.burst({ emoji: ['🌴', '✨', '💜', '🩵'], count: 26 });
      }));
      document.querySelectorAll('#view [data-som]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        FX.setSound(a.dataset.som === 'on');
        document.querySelectorAll('#view [data-som]').forEach((b) => b.classList.toggle('active', b === a));
        if (a.dataset.som === 'on') FX.play('chime');
      }));
      const mo = $('#motion');
      if (mo) mo.addEventListener('click', () => DeviceMotionEvent.requestPermission().then((r) => {
        if (r === 'granted') { addEventListener('devicemotion', onMotion); mo.textContent = '📳 ✓'; FX.play('woof'); }
      }).catch(() => {}));
      document.querySelectorAll('#view [data-play]').forEach((b) => b.addEventListener('click', () => {
        if (!FX.soundOn()) { toast(t('Som desligado')); return; }
        if (b.dataset.play === 'boom') FX.fireworks(3); else FX.play(b.dataset.play);
        b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      }));
      const sel = $('#sim');
      sel.value = sessionStorage.getItem(SIM_KEY) || '';
      if (sel.value !== (sessionStorage.getItem(SIM_KEY) || '')) sel.value = '';
      sel.addEventListener('change', () => {
        if (sel.value) sessionStorage.setItem(SIM_KEY, sel.value); else sessionStorage.removeItem(SIM_KEY);
        location.hash = '#/hoje';
      });
    },
  };
}

function viewOrcamento() {
  const o = T.orcamento;
  const meta = T.viagem.meta;
  const pct = meta ? Math.round((o.total / meta) * 100) : 0;
  const maxCat = Math.max(...o.categorias.map((c) => c.planejado || 0));
  const p = T.viagem.viajantes;
  return {
    title: t('Orçamento'), tab: 'mais', back: '#/mais',
    html: `
    <div class="card">
      <div class="kicker"><span>${t('Total planejado')}</span></div>
      <h3 style="font-size:28px">${brl(o.total)}</h3>
      <div class="bar ${o.total > meta ? 'over' : ''}"><i style="width:${Math.min(pct, 100)}%"></i></div>
      <div class="kv small" style="margin-top:8px"><span class="muted">${t('Meta {v}', { v: brl(meta) })}</span>
        <span class="v" style="color:${o.total > meta ? 'var(--terra)' : 'var(--ok)'}">${o.total > meta ? t('{v} acima', { v: brl(o.total - meta) }) : t('{v} abaixo', { v: brl(meta - o.total) })}</span></div>
      <dl class="facts">
        <dt>${t('Por pessoa')}</dt><dd>${brl(o.total / p)}</dd>
        <dt>${t('Por dia de viagem')}</dt><dd>${brl(o.total / T.dias.length)}</dd>
      </dl>
    </div>
    <div class="section"><h2>${t('Por categoria')}</h2><div class="card">
      ${o.categorias.map((c) => `<div class="kv"><span>${esc(d(c.categoria))}</span><span class="v">${brl(c.planejado)}</span></div>
        <div class="bar"><i style="width:${maxCat ? (c.planejado / maxCat) * 100 : 0}%"></i></div>`).join('')}
    </div></div>
    <div class="section"><h2>${t('Por cidade')}</h2><div class="card">
      <table class="tbl"><thead><tr><th>${t('Cidade')}</th><th class="r">${t('Comida/dia*')}</th><th class="r">${t('Total')}</th></tr></thead><tbody>
      ${o.porCidade.map((c) => `<tr><td>${esc(cityName(c.cidade))} <span class="muted small">· ${c.noites}n</span></td><td class="r">${brl(c.alimentacaoDia)}</td><td class="r">${brl(c.total)}</td></tr>`).join('')}
      </tbody></table>
      <p class="small muted">${t('* alimentação por pessoa por dia. Os totais por cidade não incluem passagens nem os extras abaixo.')}</p>
    </div></div>
    <div class="section"><h2>${t('Extras da viagem')}</h2><div class="card">
      ${o.extras.map((e) => `<div class="kv"><span>${esc(d(e.item))}</span><span class="v">${brl(e.valor)}</span></div>`).join('')}
    </div></div>
    <div class="section"><h2>${t('Câmbio usado no planejamento')}</h2><div class="card">
      <table class="tbl"><thead><tr><th>${t('Moeda')}</th><th class="r">${t('Cotação')}</th><th class="r">${t('Com IOF/spread')}</th></tr></thead><tbody>
      ${T.cambio.filter((c) => c.moeda !== 'BRL').map((c) => `<tr><td>${esc(c.moeda)}</td><td class="r">${rate(c.cotacao)}</td><td class="r">${rate(c.efetiva)}</td></tr>`).join('')}
      </tbody></table>
      <p class="small muted">${t('Cotações de referência da planilha, não são em tempo real.')}</p>
    </div></div>`,
  };
}

function viewChecklist() {
  const pending = T.checklist.filter((c) => c.status !== 'Feito');
  const done = T.checklist.filter((c) => c.status === 'Feito');
  const item = (c) => `<article class="card"><div class="kicker"><span>${esc(d(c.categoria) || '')}${c.limite ? ` · ${t('até {d}', { d: fmtDay(c.limite) })}` : ''}</span>${badge(c.status)}</div>
    <h3 style="font-size:16px">${esc(d(c.tarefa))}</h3>${c.obs ? `<p class="small muted">${esc(d(c.obs))}</p>` : ''}</article>`;
  return {
    title: t('Checklist'), tab: 'mais', back: '#/mais',
    html: `
    <div class="section" style="margin-top:0"><h2>${t('Pendentes ({n})', { n: pending.length })}</h2>
      ${pending.length ? `<div class="stack">${pending.map(item).join('')}</div>` : `<div class="card empty">${t('Tudo feito! 🎉')}</div>`}</div>
    <div class="section"><h2>${t('Feitas ({n})', { n: done.length })}</h2><div class="stack">${done.map(item).join('')}</div></div>`,
  };
}

function viewUteis() {
  const tel = (n, label) => `<div class="kv"><span>${t(label)}</span><a class="v" href="tel:${n}">${n}</a></div>`;
  const kv = (k, v) => `<div class="kv"><span>${t(k)}</span><span class="v">${t(v)}</span></div>`;
  return {
    title: t('Informações úteis'), tab: 'mais', back: '#/mais',
    html: `
    <div class="section" style="margin-top:0"><h2>${t('Emergência')}</h2><div class="card">
      ${tel('112', 'Emergência geral (Europa toda, inclusive Reino Unido)')}
      ${tel('999', 'Reino Unido — emergência')}
      ${tel('17', 'França — polícia')}
      ${tel('15', 'França — ambulância (SAMU)')}
      ${tel('117', 'Suíça — polícia')}
      ${tel('144', 'Suíça — ambulância')}
      <p class="small muted">${t('Na dúvida, ligue 112: funciona em todos os países do roteiro, mesmo de celular estrangeiro.')}</p>
    </div></div>
    <div class="section"><h2>${t('Fuso horário (em relação a Curitiba)')}</h2><div class="card">
      ${kv('Londres · 18–23 mar', '+3h')}
      ${kv('Amsterdã, Paris, Suíça · até 27 mar', '+4h')}
      ${kv('A partir de 28 mar (horário de verão europeu)', '+5h')}
      <p class="small muted">${t('Na madrugada de 28/03 os relógios na Europa adiantam 1 hora — vocês estarão em Paris. O celular ajusta sozinho.')}</p>
    </div></div>
    <div class="section"><h2>${t('Tomadas')}</h2><div class="card">
      ${kv('Reino Unido', 'tipo G (3 pinos retangulares)')}
      ${kv('Holanda e França', 'tipos C, E, F')}
      ${kv('Suíça', 'tipo J')}
      <p class="small muted">${t('A tomada suíça (J) aceita plugue tipo C (2 pinos finos), mas não os plugues grossos E/F. Leve adaptador.')}</p>
    </div></div>
    <div class="section"><h2>${t('Moedas')}</h2><div class="card">
      ${kv('Reino Unido', 'Libra (GBP)')}
      ${kv('Holanda e França', 'Euro (EUR)')}
      ${kv('Suíça', 'Franco suíço (CHF)')}
    </div></div>
    <div class="section"><h2>${t('Seguro viagem e contatos')}</h2><div class="card">
      <p class="muted" style="margin:0">${t('A preencher: seguradora, nº da apólice e telefone de assistência 24h; consulados do Brasil nas cidades do roteiro.')}</p>
    </div></div>`,
  };
}

function allDocs() {
  const out = [];
  T.estadias.forEach((st) => (st.pdfs || []).forEach((doc) => out.push({ doc, kind: 'estadia', item: st })));
  T.transportes.forEach((m) => (m.pdfs || []).forEach((doc) => out.push({ doc, kind: 'transporte', item: m })));
  (T.eta || []).forEach((e) => (e.pdfs || []).forEach((doc) => out.push({ doc, kind: 'eta', item: e })));
  return out;
}
const findDoc = (id) => allDocs().find((x) => x.doc.id === id);
const docTitle = (x) => x.kind === 'estadia'
  ? (x.item.hotel || t('Hospedagem em {c}', { c: cityName(x.item.cidade) }))
  : x.kind === 'eta' ? `ETA · ${x.item.pessoa}`
    : `${route(x.item.trecho)} · ${docLabel(x.doc)}`;
const fmtFullDate = (iso) => `${fmtDay(iso)} ${iso.slice(0, 4)}`;

function viewDocumentos() {
  const docs = allDocs();
  if (!docs.length) {
    return {
      title: t('Documentos'), tab: 'mais', back: '#/mais',
      html: `<div class="card empty">
        <div style="font-size:34px">📄</div>
        <p><b>${t('Ainda não há documentos.')}</b></p>
        <p class="small">${t('Perto da viagem, os PDFs e QR codes de passagens, ingressos e seguro entram aqui e ficam disponíveis sem internet.')}</p>
      </div>`,
    };
  }
  const group = (kind, label) => {
    const rows = docs.filter((x) => x.kind === kind).map((x) => {
      const e = x.item;
      const when = kind === 'estadia' ? `${cityName(e.cidade)} · ${fmtDay(e.chegada)} – ${fmtDay(e.saida)}`
        : kind === 'eta' ? [e.referencia && t('nº {r}', { r: e.referencia }), e.validade && t('válido até {d}', { d: fmtFullDate(e.validade) }),
          e.passaporteFinal && t('passaporte final {p}', { p: e.passaporteFinal })].filter(Boolean).join(' · ')
          : fmtDayWeek(e.data);
      return `<a class="row" href="#/doc/${x.doc.id}"><div class="date" style="font-size:22px">📄</div>
        <div class="body"><div class="t">${esc(docTitle(x))}</div><div class="s">${esc(when)}</div></div><div class="chev">›</div></a>`;
    }).join('');
    return rows ? `<div class="section"><h2>${t(label)}</h2><div class="group">${rows}</div></div>` : '';
  };
  return {
    title: t('Documentos'), tab: 'mais', back: '#/mais',
    html: `<p class="small muted" style="margin-top:0">🔒 ${t('Disponíveis sem internet neste celular.')}</p>
      ${group('eta', 'Entrada no Reino Unido (ETA)')}
      ${docs.some((x) => x.kind === 'eta') ? `<p class="small muted">${t('Não precisa imprimir: basta o passaporte cadastrado.')}</p>` : ''}
      ${group('transporte', 'Transportes')}${group('estadia', 'Hospedagens')}`,
  };
}

/* ---------- PDFs: baixados criptografados, guardados no celular, abertos dentro do app */
const docUrl = (id) => new URL(`docs/${id}.bin`, location.href).href;

async function docBytes(id) {
  let res;
  const cache = 'caches' in window ? await caches.open(DOCS_CACHE) : null;
  if (cache) res = await cache.match(docUrl(id));
  if (!res) {
    try { res = await fetch(docUrl(id), { cache: 'no-cache' }); } catch (_) { res = null; }
    if (!res || !res.ok) throw new Error(t('Abra o app uma vez com internet para baixar este PDF.'));
    if (cache) await cache.put(docUrl(id), res.clone());
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, KEY, buf.slice(12));
  return new Uint8Array(plain);
}

/* Depois de desbloquear: baixa os PDFs que ainda não estão no celular e apaga os que saíram da planilha. */
async function prefetchDocs() {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(DOCS_CACHE);
    const wanted = new Set(allDocs().map((x) => docUrl(x.doc.id)));
    if (T.intro) wanted.add(docUrl(T.intro.id));
    for (const req of await cache.keys()) if (!wanted.has(req.url)) await cache.delete(req);
    for (const url of wanted) {
      if (await cache.match(url)) continue;
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.ok && !res.redirected) await cache.put(url, res);
    }
  } catch (_) { /* sem internet: tenta de novo na próxima abertura */ }
}

let pdfjsLib = null;
async function loadPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import(new URL('vendor/pdfjs/pdf.min.js', location.href).href);
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', location.href).href;
  }
  return pdfjsLib;
}

let docBack = '#/reservas';
const isImage = (doc) => (doc.tipo || '').startsWith('image/');
const isPdf = (doc) => !doc.tipo || doc.tipo === 'application/pdf';
function viewDoc(id) {
  const x = findDoc(id);
  if (!x) return viewDocumentos();
  return {
    title: docTitle(x), tab: x.kind === 'estadia' ? 'reservas' : 'reservas', back: docBack,
    html: `
    <div class="actions" style="margin-top:0">
      <button class="btn" type="button" id="sharepdf" disabled>${t(isPdf(x.doc) ? '⇪ Compartilhar / salvar PDF' : '⇪ Compartilhar / salvar')}</button>
    </div>
    <p class="small muted" id="pdfinfo">${t(isPdf(x.doc) ? 'Abrindo o PDF…' : 'Abrindo…')}</p>
    <div id="pdfbox" class="pdfbox"></div>`,
    after: () => { renderPdf(x.doc); },
  };
}

async function renderPdf(doc) {
  const box = $('#pdfbox');
  try {
    const bytes = await docBytes(doc.id);
    const share = $('#sharepdf');
    if (share) {
      share.disabled = false;
      share.addEventListener('click', () => sharePdf(bytes, doc.nome, doc.tipo));
    }
    if ((doc.tipo || '').startsWith('text/')) {
      const text = new TextDecoder().decode(bytes);
      const div = document.createElement('div');
      div.className = 'card emailtext';
      div.innerHTML = esc(text).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
      if (!box.isConnected) return;
      box.appendChild(div);
      $('#pdfinfo').textContent = doc.nome;
      return;
    }
    if (isImage(doc)) {
      const img = document.createElement('img');
      img.className = 'pdfpage';
      img.alt = doc.nome;
      img.src = URL.createObjectURL(new Blob([bytes], { type: doc.tipo }));
      if (!box.isConnected) return;
      box.appendChild(img);
      $('#pdfinfo').textContent = doc.nome;
      return;
    }
    const lib = await loadPdfJs();
    const pdf = await lib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
    if (!box.isConnected) return;
    $('#pdfinfo').textContent = `${doc.nome} · ${plural(pdf.numPages, '{n} página', '{n} páginas')}`;
    const width = box.clientWidth || 340;
    const sharp = Math.min(window.devicePixelRatio || 1, 2) * 1.5; // nitidez extra para quando der zoom
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: (width / base.width) * sharp });
      const canvas = document.createElement('canvas');
      canvas.className = 'pdfpage';
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      if (!box.isConnected) return;
      box.appendChild(canvas);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) {
    if (!box || !box.isConnected) return;
    const msg = e && e.message && e.message.includes(t('Abra o app uma vez com internet para baixar este PDF.'))
      ? e.message : t('Não foi possível abrir o PDF.');
    $('#pdfinfo').textContent = '';
    box.innerHTML = `<div class="card empty">${esc(msg)}</div>`;
  }
}

async function sharePdf(bytes, name, type = 'application/pdf') {
  const file = new File([bytes], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* =========================================================
   Roteamento
   ========================================================= */
const ROUTES = {
  hoje: viewHoje, roteiro: viewRoteiro, dia: viewDia, reservas: viewReservas,
  notas: viewNotas, nota: viewNota, mais: viewMais,
  orcamento: viewOrcamento, checklist: viewChecklist, uteis: viewUteis, documentos: viewDocumentos, doc: viewDoc, passaporte: viewPassaporte,
};

let lastTab = null;
// posição da rolagem de cada tela, para voltar exatamente de onde saiu
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const scrollPos = {};
let lastHash = '', lastBack = '';
function render() {
  if (lastHash) scrollPos[lastHash] = window.scrollY;
  const prevHash = lastHash, prevBack = lastBack;
  if (stopSnow) { stopSnow(); stopSnow = null; }
  clearInterval(liveTimer); clearTimeout(idleTimer); idleTimer = null; clearTimeout(findTimer);
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  if (name !== 'doc') docBack = location.hash || '#/hoje';
  const view = (ROUTES[name] || viewHoje)(arg);
  const appName = LANG === 'en' ? 'Europe 2027' : 'Europa 2027';
  const title = view.title === 'Europa 2027' ? appName : view.title;
  $('#title').textContent = title;
  document.title = title === appName ? appName : `${title} — ${appName}`;
  const back = $('#back');
  back.hidden = !view.back;
  back.onclick = () => { location.hash = view.back; };
  const viewEl = $('#view');
  viewEl.innerHTML = view.html;
  viewEl.classList.remove('enter');
  void viewEl.offsetWidth;
  viewEl.classList.add('enter');
  document.querySelectorAll('.tabbar a').forEach((a) => {
    const on = a.dataset.tab === view.tab;
    a.classList.toggle('active', on);
    if (on && lastTab && lastTab !== view.tab) { a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); }
  });
  if (lastTab && lastTab !== view.tab) FX.play('tap');
  lastTab = view.tab;
  if (view.after) view.after();
  lastHash = location.hash || '#/hoje'; lastBack = view.back || '';
  const returning = prevBack && prevBack === lastHash && scrollPos[lastHash] != null;
  window.scrollTo(0, returning ? scrollPos[lastHash] : 0);
  if (returning) {
    // destaca o item de onde veio (ex.: o dia aberto no Roteiro), trazendo-o para a tela se preciso
    const from = [...viewEl.querySelectorAll('a[href]')].find((a) => a.getAttribute('href') === prevHash);
    if (from) {
      const r = from.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight - 80) from.scrollIntoView({ block: 'center' });
      from.classList.remove('backhere'); void from.offsetWidth; from.classList.add('backhere');
    }
  }
  renderedDay = todayISO();
}

/* =========================================================
   Desbloqueio: os dados vêm criptografados (data.enc.js).
   A senha é pedida uma vez; a chave fica guardada neste aparelho para funcionar offline.
   ========================================================= */
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

async function decryptWith(key, enc) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv) }, key, unb64(enc.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}

async function tryStoredKey(enc) {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY_KEY));
    if (!stored || stored.salt !== enc.salt) return null;
    const key = await crypto.subtle.importKey('raw', unb64(stored.key), 'AES-GCM', false, ['decrypt']);
    const data = await decryptWith(key, enc);
    KEY = key;
    return data;
  } catch (_) { return null; }
}

function askPassword(enc) {
  document.body.classList.add('locked');
  $('#back').hidden = true;
  return new Promise((resolve) => {
    const draw = () => {
      $('#title').textContent = LANG === 'en' ? 'Europe 2027' : 'Europa 2027';
      $('#view').innerHTML = `
        <section class="hero" style="margin-top:8px">
          <div class="kicker">${t('Acesso protegido')}</div>
          <h2>${LANG === 'en' ? 'Europe 2027' : 'Europa 2027'}</h2>
          <div class="sub">${t('Digite a senha da viagem. Ela é pedida só uma vez neste celular.')}</div>
        </section>
        <form id="unlock" class="card" style="margin-top:16px" autocomplete="off">
          <input id="pass" type="password" placeholder="${esc(t('Senha'))}" autocomplete="current-password"
            style="width:100%;font:inherit;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">
          <button class="btn primary block" style="margin-top:12px" type="submit">${t('Entrar')}</button>
          <div class="saved" id="msg"></div>
        </form>`;
      $('#pass').focus();
      $('#unlock').addEventListener('submit', async (e) => {
        e.preventDefault();
        $('#msg').textContent = t('Verificando…');
        try {
          const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('#pass').value), 'PBKDF2', false, ['deriveKey']);
          const key = await crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: unb64(enc.salt), iterations: enc.iter, hash: 'SHA-256' },
            base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
          const data = await decryptWith(key, enc);
          localStorage.setItem(KEY_KEY, JSON.stringify({ salt: enc.salt, key: b64(await crypto.subtle.exportKey('raw', key)) }));
          KEY = key;
          resolve(data);
        } catch (_) {
          $('#msg').textContent = t('Senha incorreta.');
        }
      });
    };
    onLangChange = draw;
    draw();
  });
}

async function unlock() {
  const enc = window.TRIP_ENC;
  if (!enc) throw new Error(t('Dados da viagem não encontrados.'));
  return (await tryStoredKey(enc)) || askPassword(enc);
}

function forgetKey() {
  if (!confirm(t('Esquecer a senha neste celular? Vai ser preciso digitá-la de novo (com internet ou não). As notas não são apagadas.'))) return;
  localStorage.removeItem(KEY_KEY);
  location.hash = '#/hoje';
  location.reload();
}

/* Se o dia mudou enquanto o app estava aberto ou em segundo plano, redesenha as telas que dependem da data. */
let renderedDay = null;
const DATE_VIEWS = ['', 'hoje', 'roteiro', 'mais'];
function refreshIfDayChanged() {
  if (!T || document.visibilityState === 'hidden') return;
  const day = todayISO();
  if (day === renderedDay) return;
  renderedDay = day;
  hojeAnimated = false; // dia novo: o placar gira de novo
  const name = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (DATE_VIEWS.includes(name)) render();
}

applyChrome();
document.querySelectorAll('[data-flag]').forEach((b) => b.addEventListener('click', () => changeLang(b.dataset.flag)));
unlock().then((data) => {
  T = data;
  onLangChange = () => {
    // preserva rascunho de nota que esteja sendo digitado
    const ta = $('#notetext');
    const draft = ta ? ta.value : null;
    render();
    if (draft != null && $('#notetext')) $('#notetext').value = draft;
  };
  document.body.classList.remove('locked');
  window.addEventListener('hashchange', render);
  introDone = playIntro();
  render();

  document.addEventListener('visibilitychange', refreshIfDayChanged);
  window.addEventListener('pageshow', refreshIfDayChanged);
  window.addEventListener('focus', refreshIfDayChanged);
  setInterval(refreshIfDayChanged, 60 * 1000);
  prefetchDocs();
  refreshRates();
}).catch((e) => {
  $('#view').innerHTML = `<div class="card empty">${esc(e.message)}</div>`;
});

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
