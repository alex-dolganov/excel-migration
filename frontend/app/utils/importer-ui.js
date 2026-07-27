let importerUiTranslator = null

export function setImporterUiTranslator(t) {
  importerUiTranslator = typeof t === 'function' ? t : null
}

export function translateImporterUi(key, params = null, fallback = '') {
  if (importerUiTranslator) {
    const translated = String((params ? importerUiTranslator(key, params) : importerUiTranslator(key)) || '').trim()
    if (translated && translated !== key) {
      return translated
    }
  }

  if (!params) {
    return fallback
  }

  return Object.entries(params).reduce(
    (message, [name, value]) => message.replaceAll(`{${name}}`, String(value)),
    fallback,
  )
}

let importerUiLocale = 'ru'

export function setImporterUiLocale(loc) {
  importerUiLocale = (typeof loc === 'string' && loc) ? loc : 'ru'
}

// Translation map for hardcoded Russian strings consumed from data constants
// (scenarios, guides, hints, labels). We localize at the point of consumption
// instead of mutating the constants, so default ru behavior (and node tests
// that never set a locale) keep returning the original Russian text.
const _RU_TEXT_I18N = {
  // TASK_IMPORT_SCENARIOS
  'Задачи и подзадачи': { en: 'Tasks and subtasks', br: 'Tarefas e subtarefas' },
  'Каждая строка создаёт задачу или подзадачу.': { en: 'Each row creates a task or subtask.', br: 'Cada linha cria uma tarefa ou subtarefa.' },
  'TITLE': { en: 'TITLE', br: 'TITLE' },
  'RESPONSIBLE_ID или исполнитель по умолчанию': { en: 'RESPONSIBLE_ID or the default assignee', br: 'RESPONSIBLE_ID ou o responsável padrão' },
  'Создаёт отдельную задачу. Для подзадач используйте PARENT_ID.': { en: 'Creates a separate task. Use PARENT_ID for subtasks.', br: 'Cria uma tarefa separada. Use PARENT_ID para subtarefas.' },
  'Импорт задач и подзадач': { en: 'Importing tasks and subtasks', br: 'Importação de tarefas e subtarefas' },
  'Каждая строка создаёт отдельную задачу. Для подзадач можно указать родительскую задачу через PARENT_ID.': { en: 'Each row creates a separate task. For subtasks, you can specify the parent task via PARENT_ID.', br: 'Cada linha cria uma tarefa separada. Para subtarefas, você pode indicar a tarefa pai via PARENT_ID.' },
  'Минимум для импорта: TITLE и RESPONSIBLE_ID или выбранный исполнитель по умолчанию.': { en: 'Minimum to import: TITLE and RESPONSIBLE_ID or the selected default assignee.', br: 'Mínimo para importar: TITLE e RESPONSIBLE_ID ou o responsável padrão selecionado.' },
  'Если нужен внешний ключ для последующих связей, добавьте XML_ID.': { en: 'If you need an external key for later links, add XML_ID.', br: 'Se precisar de uma chave externa para vínculos posteriores, adicione XML_ID.' },
  'PARENT_ID принимает Bitrix ID задачи или XML_ID.': { en: 'PARENT_ID accepts a Bitrix task ID or XML_ID.', br: 'PARENT_ID aceita um ID de tarefa do Bitrix ou XML_ID.' },
  'Сообщения в чат задачи': { en: 'Messages to the task chat', br: 'Mensagens no chat da tarefa' },
  'Каждая строка отправляет одно сообщение в чат выбранной задачи.': { en: 'Each row posts one message to the chat of the selected task.', br: 'Cada linha envia uma mensagem ao chat da tarefa selecionada.' },
  'TASK_ID': { en: 'TASK_ID', br: 'TASK_ID' },
  'AUTHOR_ID или пользователь по умолчанию': { en: 'AUTHOR_ID or the default user', br: 'AUTHOR_ID ou o usuário padrão' },
  'POST_MESSAGE': { en: 'POST_MESSAGE', br: 'POST_MESSAGE' },
  'Импортирует запись внутрь существующей задачи по TASK_ID.': { en: 'Imports the record into an existing task by TASK_ID.', br: 'Importa o registro para uma tarefa existente por TASK_ID.' },
  'Импорт сообщений в чат задачи': { en: 'Importing messages to the task chat', br: 'Importação de mensagens para o chat da tarefa' },
  'Минимум для импорта: TASK_ID, POST_MESSAGE и AUTHOR_ID или выбранный пользователь по умолчанию.': { en: 'Minimum to import: TASK_ID, POST_MESSAGE and AUTHOR_ID or the selected default user.', br: 'Mínimo para importar: TASK_ID, POST_MESSAGE e AUTHOR_ID ou o usuário padrão selecionado.' },
  'TASK_ID можно передавать как Bitrix ID задачи или XML_ID.': { en: 'TASK_ID can be passed as a Bitrix task ID or XML_ID.', br: 'TASK_ID pode ser informado como ID de tarefa do Bitrix ou XML_ID.' },
  'Если AUTHOR_ID указан в файле, он имеет приоритет над пользователем по умолчанию.': { en: 'If AUTHOR_ID is set in the file, it takes priority over the default user.', br: 'Se AUTHOR_ID estiver definido no arquivo, ele tem prioridade sobre o usuário padrão.' },
  'Чек-листы в задачи': { en: 'Checklists into tasks', br: 'Checklists para tarefas' },
  'Каждая строка создаёт один пункт чек-листа в выбранной задаче.': { en: 'Each row creates one checklist item in the selected task.', br: 'Cada linha cria um item de checklist na tarefa selecionada.' },
  'Добавляет пункт чек-листа в существующую задачу по TASK_ID.': { en: 'Adds a checklist item to an existing task by TASK_ID.', br: 'Adiciona um item de checklist a uma tarefa existente por TASK_ID.' },
  'Импорт чек-листов в задачи': { en: 'Importing checklists into tasks', br: 'Importação de checklists para tarefas' },
  'Минимум для импорта: TASK_ID и TITLE.': { en: 'Minimum to import: TASK_ID and TITLE.', br: 'Mínimo para importar: TASK_ID e TITLE.' },
  'IS_COMPLETE позволяет сразу отметить пункт выполненным.': { en: 'IS_COMPLETE lets you mark the item as completed right away.', br: 'IS_COMPLETE permite marcar o item como concluído imediatamente.' },
  'Массовые вложения в задачи': { en: 'Bulk attachments to tasks', br: 'Anexos em massa para tarefas' },
  'Один файл прикрепляется ко всем найденным задачам по выбранному фильтру.': { en: 'A single file is attached to all tasks found by the selected filter.', br: 'Um único arquivo é anexado a todas as tarefas encontradas pelo filtro selecionado.' },
  'Фильтр задач': { en: 'Task filter', br: 'Filtro de tarefas' },
  'Файл-вложение': { en: 'Attachment file', br: 'Arquivo de anexo' },
  'Находит задачи по фильтру и прикрепляет к каждой выбранный файл.': { en: 'Finds tasks by the filter and attaches the selected file to each.', br: 'Encontra tarefas pelo filtro e anexa o arquivo selecionado a cada uma.' },
  'Массовое добавление вложений в задачи': { en: 'Bulk adding attachments to tasks', br: 'Adição em massa de anexos a tarefas' },
  'Настройте фильтр задач, загрузите один файл и прикрепите его ко всем найденным задачам.': { en: 'Set up the task filter, upload one file, and attach it to all the tasks found.', br: 'Configure o filtro de tarefas, envie um arquivo e anexe-o a todas as tarefas encontradas.' },
  'Excel-файл здесь не нужен: сценарий работает по фильтру задач.': { en: 'No Excel file is needed here: the scenario works by a task filter.', br: 'Nenhum arquivo Excel é necessário aqui: o cenário funciona por um filtro de tarefas.' },
  'Один загруженный файл будет добавлен во все найденные задачи.': { en: 'A single uploaded file will be added to all tasks found.', br: 'Um único arquivo enviado será adicionado a todas as tarefas encontradas.' },
  'Перед запуском можно проверить выборку и количество найденных задач.': { en: 'Before running, you can review the selection and the number of tasks found.', br: 'Antes de executar, você pode revisar a seleção e o número de tarefas encontradas.' },
  // CRM_IMPORT_SCENARIOS
  'Импорт встреч/звонков CRM': { en: 'Importing CRM meetings/calls', br: 'Importação de reuniões/chamadas do CRM' },
  'Каждая строка создаёт отдельную активность CRM для существующей записи.': { en: 'Each row creates a separate CRM activity for an existing record.', br: 'Cada linha cria uma atividade de CRM separada para um registro existente.' },
  'OWNER_TYPE_ID': { en: 'OWNER_TYPE_ID', br: 'OWNER_TYPE_ID' },
  'OWNER_ID': { en: 'OWNER_ID', br: 'OWNER_ID' },
  'TYPE_ID': { en: 'TYPE_ID', br: 'TYPE_ID' },
  'SUBJECT': { en: 'SUBJECT', br: 'SUBJECT' },
  'Импортирует активность в таймлайн выбранной CRM-записи.': { en: 'Imports the activity into the timeline of the selected CRM record.', br: 'Importa a atividade para a linha do tempo do registro de CRM selecionado.' },
  'Минимум для импорта: OWNER_TYPE_ID, OWNER_ID, TYPE_ID и SUBJECT.': { en: 'Minimum to import: OWNER_TYPE_ID, OWNER_ID, TYPE_ID and SUBJECT.', br: 'Mínimo para importar: OWNER_TYPE_ID, OWNER_ID, TYPE_ID e SUBJECT.' },
  'Для звонков и email обязательно заполните COMMUNICATIONS_VALUE телефоном или email.': { en: 'For calls and emails, be sure to fill COMMUNICATIONS_VALUE with a phone number or email.', br: 'Para chamadas e e-mails, preencha COMMUNICATIONS_VALUE com um telefone ou e-mail.' },
  'OWNER_TYPE_ID принимает тип сущности CRM: 1 — лид, 2 — сделка, 3 — контакт, 4 — компания.': { en: 'OWNER_TYPE_ID accepts a CRM entity type: 1 — lead, 2 — deal, 3 — contact, 4 — company.', br: 'OWNER_TYPE_ID aceita um tipo de entidade do CRM: 1 — lead, 2 — negócio, 3 — contato, 4 — empresa.' },
  'Импорт комментариев CRM': { en: 'Importing CRM comments', br: 'Importação de comentários do CRM' },
  'Каждая строка добавляет комментарий в таймлайн существующей CRM-записи.': { en: 'Each row adds a comment to the timeline of an existing CRM record.', br: 'Cada linha adiciona um comentário à linha do tempo de um registro de CRM existente.' },
  'ENTITY_TYPE': { en: 'ENTITY_TYPE', br: 'ENTITY_TYPE' },
  'ENTITY_ID': { en: 'ENTITY_ID', br: 'ENTITY_ID' },
  'COMMENT': { en: 'COMMENT', br: 'COMMENT' },
  'Импортирует комментарий напрямую в таймлайн выбранной CRM-сущности.': { en: 'Imports the comment directly into the timeline of the selected CRM entity.', br: 'Importa o comentário diretamente para a linha do tempo da entidade de CRM selecionada.' },
  'Минимум для импорта: ENTITY_TYPE, ENTITY_ID и COMMENT.': { en: 'Minimum to import: ENTITY_TYPE, ENTITY_ID and COMMENT.', br: 'Mínimo para importar: ENTITY_TYPE, ENTITY_ID e COMMENT.' },
  'ENTITY_TYPE можно передавать как код сущности: lead, contact, company или deal.': { en: 'ENTITY_TYPE can be passed as an entity code: lead, contact, company or deal.', br: 'ENTITY_TYPE pode ser informado como código da entidade: lead, contact, company ou deal.' },
  'Комментарий попадёт в таймлайн записи как обычная заметка CRM.': { en: 'The comment will appear in the record timeline as a regular CRM note.', br: 'O comentário aparecerá na linha do tempo do registro como uma nota comum do CRM.' },
  // CRM_IMPORT_SCENARIO_GUIDES
  'Импорт контактов': { en: 'Importing contacts', br: 'Importação de contatos' },
  'Каждая строка создаёт или обновляет отдельный контакт в CRM.': { en: 'Each row creates or updates a separate contact in CRM.', br: 'Cada linha cria ou atualiza um contato separado no CRM.' },
  'Название компании в обычном импорте контактов не создаёт связь автоматически.': { en: 'A company name in a regular contact import does not create a link automatically.', br: 'O nome da empresa em uma importação comum de contatos não cria um vínculo automaticamente.' },
  'Для привязки к существующей компании используйте поле COMPANY_ID и передавайте Bitrix24 ID компании.': { en: 'To link to an existing company, use the COMPANY_ID field and pass the Bitrix24 company ID.', br: 'Para vincular a uma empresa existente, use o campo COMPANY_ID e informe o ID da empresa no Bitrix24.' },
  'Если в исходном файле есть только название компании, используйте тип импорта «Компания + Контакт».': { en: 'If the source file has only the company name, use the "Company + Contact" import type.', br: 'Se o arquivo de origem tiver apenas o nome da empresa, use o tipo de importação "Empresa + Contato".' },
  // HR_IMPORT_SCENARIOS
  'Пользователи портала': { en: 'Portal users', br: 'Usuários do portal' },
  'Каждая строка создаёт или обновляет сотрудника портала Bitrix24.': { en: 'Each row creates or updates a Bitrix24 portal employee.', br: 'Cada linha cria ou atualiza um funcionário do portal Bitrix24.' },
  'NAME': { en: 'NAME', br: 'NAME' },
  'EMAIL': { en: 'EMAIL', br: 'EMAIL' },
  'Создаёт нового пользователя или обновляет существующего по EMAIL.': { en: 'Creates a new user or updates an existing one by EMAIL.', br: 'Cria um novo usuário ou atualiza um existente por EMAIL.' },
  'Импорт пользователей': { en: 'Importing users', br: 'Importação de usuários' },
  'Каждая строка файла создаёт нового сотрудника или обновляет существующего.': { en: 'Each file row creates a new employee or updates an existing one.', br: 'Cada linha do arquivo cria um novo funcionário ou atualiza um existente.' },
  'Минимум для создания: NAME и EMAIL.': { en: 'Minimum to create: NAME and EMAIL.', br: 'Mínimo para criar: NAME e EMAIL.' },
  'Для обновления существующих пользователей выберите стратегию дублей «Обновить» и укажите EMAIL как ключ.': { en: 'To update existing users, choose the "Update" duplicate strategy and set EMAIL as the key.', br: 'Para atualizar usuários existentes, escolha a estratégia de duplicatas "Atualizar" e defina EMAIL como chave.' },
  'UF_DEPARTMENT принимает числовой ID отдела, несколько отделов — через запятую.': { en: 'UF_DEPARTMENT accepts a numeric department ID; multiple departments are separated by commas.', br: 'UF_DEPARTMENT aceita um ID numérico de departamento; vários departamentos são separados por vírgulas.' },
  'ACTIVE: «Да» / «1» — активен, «Нет» / «0» — заблокирован.': { en: 'ACTIVE: "Yes" / "1" — active, "No" / "0" — blocked.', br: 'ACTIVE: "Sim" / "1" — ativo, "Não" / "0" — bloqueado.' },
  'Организационная структура': { en: 'Organizational structure', br: 'Estrutura organizacional' },
  'Каждая строка создаёт или обновляет отдел в структуре компании.': { en: 'Each row creates or updates a department in the company structure.', br: 'Cada linha cria ou atualiza um departamento na estrutura da empresa.' },
  'Создаёт отдел или обновляет существующий по названию.': { en: 'Creates a department or updates an existing one by name.', br: 'Cria um departamento ou atualiza um existente pelo nome.' },
  'Импорт отделов': { en: 'Importing departments', br: 'Importação de departamentos' },
  'Каждая строка создаёт отдел или обновляет существующий по точному совпадению названия.': { en: 'Each row creates a department or updates an existing one by exact name match.', br: 'Cada linha cria um departamento ou atualiza um existente por correspondência exata do nome.' },
  'Минимум для создания: NAME (название отдела).': { en: 'Minimum to create: NAME (department name).', br: 'Mínimo para criar: NAME (nome do departamento).' },
  'PARENT — ID родительского отдела для построения иерархии.': { en: 'PARENT — the parent department ID for building the hierarchy.', br: 'PARENT — o ID do departamento pai para construir a hierarquia.' },
  'UF_HEAD — ID пользователя Bitrix24, который станет руководителем отдела.': { en: 'UF_HEAD — the Bitrix24 user ID who will become the department head.', br: 'UF_HEAD — o ID do usuário Bitrix24 que será o chefe do departamento.' },
  'Для обновления выберите стратегию дублей «Обновить» и «Название» как ключ.': { en: 'To update, choose the "Update" duplicate strategy and "Name" as the key.', br: 'Para atualizar, escolha a estratégia de duplicatas "Atualizar" e "Nome" como chave.' },
  // LINKED_IMPORT_SCENARIOS — labels
  'Компания': { en: 'Company', br: 'Empresa' },
  'Контакт': { en: 'Contact', br: 'Contato' },
  'Сделка': { en: 'Deal', br: 'Negócio' },
  // LINKED_IMPORT_SCENARIOS — titles/descriptions/fields
  'Связанный импорт компании и контакта': { en: 'Linked import of company and contact', br: 'Importação vinculada de empresa e contato' },
  'Каждая строка создаёт или обновляет компанию и контакт с автоматической привязкой.': { en: 'Each row creates or updates a company and a contact with automatic linking.', br: 'Cada linha cria ou atualiza uma empresa e um contato com vínculo automático.' },
  'COMPANY__TITLE': { en: 'COMPANY__TITLE', br: 'COMPANY__TITLE' },
  'CONTACT__NAME или CONTACT__LAST_NAME': { en: 'CONTACT__NAME or CONTACT__LAST_NAME', br: 'CONTACT__NAME ou CONTACT__LAST_NAME' },
  'Сначала обрабатывает компанию, затем контакт и связывает их автоматически.': { en: 'Processes the company first, then the contact, and links them automatically.', br: 'Processa primeiro a empresa, depois o contato, e os vincula automaticamente.' },
  'Одна строка Excel создаёт или обновляет компанию и связанный с ней контакт.': { en: 'One Excel row creates or updates a company and its linked contact.', br: 'Uma linha do Excel cria ou atualiza uma empresa e o contato vinculado a ela.' },
  'Компания и контакт загружаются из одной строки и связываются автоматически.': { en: 'The company and contact are loaded from one row and linked automatically.', br: 'A empresa e o contato são carregados de uma linha e vinculados automaticamente.' },
  'Для компании используйте колонки с префиксом COMPANY__, для контакта с префиксом CONTACT__.': { en: 'Use columns prefixed with COMPANY__ for the company and CONTACT__ for the contact.', br: 'Use colunas com o prefixo COMPANY__ para a empresa e CONTACT__ para o contato.' },
  'Если в строке заполнена только одна часть, импортируется только она.': { en: 'If only one part is filled in a row, only that part is imported.', br: 'Se apenas uma parte estiver preenchida em uma linha, apenas ela é importada.' },
  'Связанный импорт компании и сделки': { en: 'Linked import of company and deal', br: 'Importação vinculada de empresa e negócio' },
  'Каждая строка создаёт или обновляет компанию и связанную с ней сделку.': { en: 'Each row creates or updates a company and its linked deal.', br: 'Cada linha cria ou atualiza uma empresa e o negócio vinculado a ela.' },
  'DEAL__TITLE': { en: 'DEAL__TITLE', br: 'DEAL__TITLE' },
  'Сначала обрабатывает компанию, затем создаёт или обновляет сделку и связывает её с компанией.': { en: 'Processes the company first, then creates or updates the deal and links it to the company.', br: 'Processa primeiro a empresa, depois cria ou atualiza o negócio e o vincula à empresa.' },
  'Одна строка Excel создаёт или обновляет компанию и связанную с ней сделку.': { en: 'One Excel row creates or updates a company and its linked deal.', br: 'Uma linha do Excel cria ou atualiza uma empresa e o negócio vinculado a ela.' },
  'Компания и сделка загружаются из одной строки и связываются автоматически.': { en: 'The company and deal are loaded from one row and linked automatically.', br: 'A empresa e o negócio são carregados de uma linha e vinculados automaticamente.' },
  'Для компании используйте колонки с префиксом COMPANY__, для сделки с префиксом DEAL__.': { en: 'Use columns prefixed with COMPANY__ for the company and DEAL__ for the deal.', br: 'Use colunas com o prefixo COMPANY__ para a empresa e DEAL__ para o negócio.' },
  'Если для сделки нужны суммы и этапы, используйте DEAL__OPPORTUNITY, DEAL__CURRENCY_ID и DEAL__STAGE_ID.': { en: 'If the deal needs amounts and stages, use DEAL__OPPORTUNITY, DEAL__CURRENCY_ID and DEAL__STAGE_ID.', br: 'Se o negócio precisar de valores e etapas, use DEAL__OPPORTUNITY, DEAL__CURRENCY_ID e DEAL__STAGE_ID.' },
  'Связанный импорт контакта и компании': { en: 'Linked import of contact and company', br: 'Importação vinculada de contato e empresa' },
  'Каждая строка создаёт или обновляет контакт и компанию с автоматической привязкой.': { en: 'Each row creates or updates a contact and a company with automatic linking.', br: 'Cada linha cria ou atualiza um contato e uma empresa com vínculo automático.' },
  'Сначала обрабатывает контакт, затем создаёт или обновляет компанию и связывает её с контактом.': { en: 'Processes the contact first, then creates or updates the company and links it to the contact.', br: 'Processa primeiro o contato, depois cria ou atualiza a empresa e a vincula ao contato.' },
  'Одна строка Excel создаёт или обновляет контакт и связанную с ним компанию.': { en: 'One Excel row creates or updates a contact and its linked company.', br: 'Uma linha do Excel cria ou atualiza um contato e a empresa vinculada a ele.' },
  'Контакт и компания загружаются из одной строки и связываются автоматически.': { en: 'The contact and company are loaded from one row and linked automatically.', br: 'O contato e a empresa são carregados de uma linha e vinculados automaticamente.' },
  'Для контакта используйте колонки с префиксом CONTACT__, для компании с префиксом COMPANY__.': { en: 'Use columns prefixed with CONTACT__ for the contact and COMPANY__ for the company.', br: 'Use colunas com o prefixo CONTACT__ para o contato e COMPANY__ para a empresa.' },
  'Для нескольких компаний у одного контакта повторяйте строки с одним CONTACT__EXTERNAL_KEY.': { en: 'For several companies under one contact, repeat rows with the same CONTACT__EXTERNAL_KEY.', br: 'Para várias empresas em um único contato, repita as linhas com o mesmo CONTACT__EXTERNAL_KEY.' },
  'Связанный импорт контакта и сделки': { en: 'Linked import of contact and deal', br: 'Importação vinculada de contato e negócio' },
  'Каждая строка создаёт или обновляет контакт и связанную с ним сделку.': { en: 'Each row creates or updates a contact and its linked deal.', br: 'Cada linha cria ou atualiza um contato e o negócio vinculado a ele.' },
  'Сначала обрабатывает контакт, затем создаёт или обновляет сделку и связывает её с контактом.': { en: 'Processes the contact first, then creates or updates the deal and links it to the contact.', br: 'Processa primeiro o contato, depois cria ou atualiza o negócio e o vincula ao contato.' },
  'Одна строка Excel создаёт или обновляет контакт и связанную с ним сделку.': { en: 'One Excel row creates or updates a contact and its linked deal.', br: 'Uma linha do Excel cria ou atualiza um contato e o negócio vinculado a ele.' },
  'Контакт и сделка загружаются из одной строки и связываются автоматически.': { en: 'The contact and deal are loaded from one row and linked automatically.', br: 'O contato e o negócio são carregados de uma linha e vinculados automaticamente.' },
  'Для контакта используйте колонки с префиксом CONTACT__, для сделки с префиксом DEAL__.': { en: 'Use columns prefixed with CONTACT__ for the contact and DEAL__ for the deal.', br: 'Use colunas com o prefixo CONTACT__ para o contato e DEAL__ para o negócio.' },
  'Связанный импорт сделки и компании': { en: 'Linked import of deal and company', br: 'Importação vinculada de negócio e empresa' },
  'Сначала обрабатывает сделку, затем создаёт или обновляет компанию и привязывает её к сделке.': { en: 'Processes the deal first, then creates or updates the company and links it to the deal.', br: 'Processa primeiro o negócio, depois cria ou atualiza a empresa e a vincula ao negócio.' },
  'Одна строка Excel создаёт или обновляет сделку и связанную с ней компанию.': { en: 'One Excel row creates or updates a deal and its linked company.', br: 'Uma linha do Excel cria ou atualiza um negócio e a empresa vinculada a ele.' },
  'Сделка и компания загружаются из одной строки и связываются автоматически.': { en: 'The deal and company are loaded from one row and linked automatically.', br: 'O negócio e a empresa são carregados de uma linha e vinculados automaticamente.' },
  'Для сделки используйте колонки с префиксом DEAL__, для компании с префиксом COMPANY__.': { en: 'Use columns prefixed with DEAL__ for the deal and COMPANY__ for the company.', br: 'Use colunas com o prefixo DEAL__ para o negócio e COMPANY__ para a empresa.' },
  'У одной сделки может быть только одна компания, поэтому в шаблоне достаточно данных самой сделки и компании.': { en: 'A deal can have only one company, so the deal and company data alone are enough in the template.', br: 'Um negócio pode ter apenas uma empresa, então os dados do próprio negócio e da empresa bastam no modelo.' },
  'Связанный импорт сделки и контакта': { en: 'Linked import of deal and contact', br: 'Importação vinculada de negócio e contato' },
  'Каждая строка создаёт или обновляет сделку и привязывает к ней контакт.': { en: 'Each row creates or updates a deal and links a contact to it.', br: 'Cada linha cria ou atualiza um negócio e vincula um contato a ele.' },
  'Сначала обрабатывает сделку, затем создаёт или обновляет контакт и привязывает его к сделке.': { en: 'Processes the deal first, then creates or updates the contact and links it to the deal.', br: 'Processa primeiro o negócio, depois cria ou atualiza o contato e o vincula ao negócio.' },
  'Одна строка Excel создаёт или обновляет сделку и связанный с ней контакт.': { en: 'One Excel row creates or updates a deal and its linked contact.', br: 'Uma linha do Excel cria ou atualiza um negócio e o contato vinculado a ele.' },
  'Сделка и контакт загружаются из одной строки и связываются автоматически.': { en: 'The deal and contact are loaded from one row and linked automatically.', br: 'O negócio e o contato são carregados de uma linha e vinculados automaticamente.' },
  'Для нескольких контактов к одной сделке повторяйте строки с одним DEAL__EXTERNAL_KEY.': { en: 'For several contacts on one deal, repeat rows with the same DEAL__EXTERNAL_KEY.', br: 'Para vários contatos em um único negócio, repita as linhas com o mesmo DEAL__EXTERNAL_KEY.' },
  'Для сделки используйте колонки с префиксом DEAL__, для контакта с префиксом CONTACT__.': { en: 'Use columns prefixed with DEAL__ for the deal and CONTACT__ for the contact.', br: 'Use colunas com o prefixo DEAL__ para o negócio e CONTACT__ para o contato.' },
  // generic crm fallback (buildScenarioSelectionSummary / buildEntityScenarioGuide)
  'Каждая строка создаёт или обновляет отдельную CRM-запись в выбранном разделе.': { en: 'Each row creates or updates a separate CRM record in the selected section.', br: 'Cada linha cria ou atualiza um registro de CRM separado na seção selecionada.' },
  'Импортирует записи напрямую в выбранную CRM-сущность.': { en: 'Imports records directly into the selected CRM entity.', br: 'Importa registros diretamente para a entidade de CRM selecionada.' },
  'Выберите файл, проверьте структуру, сопоставьте обязательные поля и запустите импорт.': { en: 'Select a file, check the structure, map the required fields, and run the import.', br: 'Selecione um arquivo, verifique a estrutura, mapeie os campos obrigatórios e execute a importação.' },
  'На шаге соответствия полей обязательно сопоставьте поля с пометкой «Обязательное».': { en: 'On the field mapping step, be sure to map fields marked "Required".', br: 'Na etapa de mapeamento de campos, mapeie os campos marcados como "Obrigatório".' },
  'Перед запуском проверьте найденные ошибки и потенциальные дубли.': { en: 'Before running, review the detected errors and potential duplicates.', br: 'Antes de executar, revise os erros encontrados e as duplicatas potenciais.' },
  // buildFieldGuidanceHints
  'Укажите задачу, в которую нужно импортировать запись.': { en: 'Specify the task into which the record should be imported.', br: 'Indique a tarefa para a qual o registro deve ser importado.' },
  'Поддерживаются Bitrix ID задачи и внешний ключ XML_ID.': { en: 'A Bitrix task ID and the XML_ID external key are supported.', br: 'São aceitos o ID de tarefa do Bitrix e a chave externa XML_ID.' },
  'Используйте поле для импорта подзадач с привязкой к родительской задаче.': { en: 'Use this field to import subtasks linked to a parent task.', br: 'Use este campo para importar subtarefas vinculadas a uma tarefa pai.' },
  'Укажите Bitrix24 ID компании, чтобы привязать запись к существующей компании.': { en: 'Specify the Bitrix24 company ID to link the record to an existing company.', br: 'Informe o ID da empresa no Bitrix24 para vincular o registro a uma empresa existente.' },
  'Если у вас есть только название компании, используйте тип импорта «Компания + Контакт».': { en: 'If you only have the company name, use the "Company + Contact" import type.', br: 'Se você tiver apenas o nome da empresa, use o tipo de importação "Empresa + Contato".' },
  'Выберите соответствие значений в блоке маппинга списков ниже.': { en: 'Choose the value matches in the list mapping block below.', br: 'Escolha as correspondências de valores no bloco de mapeamento de listas abaixo.' },
  'Несколько значений можно передавать через ";" или с новой строки.': { en: 'Multiple values can be passed separated by ";" or on a new line.', br: 'Vários valores podem ser informados separados por ";" ou em uma nova linha.' },
  'Поддерживаются форматы: YYYY-MM-DD, DD.MM.YYYY, DD/MM/YYYY, MM/DD/YYYY.': { en: 'Supported formats: YYYY-MM-DD, DD.MM.YYYY, DD/MM/YYYY, MM/DD/YYYY.', br: 'Formatos suportados: YYYY-MM-DD, DD.MM.YYYY, DD/MM/YYYY, MM/DD/YYYY.' },
  'Для чисел поддерживаются значения с точкой или запятой.': { en: 'For numbers, values with a dot or a comma are supported.', br: 'Para números, são aceitos valores com ponto ou vírgula.' },
  'Допустимые значения: 1, 0, true, false, yes, no, да, нет.': { en: 'Allowed values: 1, 0, true, false, yes, no, yes, no.', br: 'Valores permitidos: 1, 0, true, false, yes, no, sim, não.' },
  'Вставьте ссылку на файл (http/https).': { en: 'Paste a link to the file (http/https).', br: 'Cole um link para o arquivo (http/https).' },
  'Поддерживаются: прямая ссылка, ссылка «Поделиться» из Яндекс Диска, Google Drive, Dropbox, OneDrive.': { en: 'Supported: a direct link, or a "Share" link from Yandex Disk, Google Drive, Dropbox, OneDrive.', br: 'Suportado: um link direto ou um link de "Compartilhar" do Yandex Disk, Google Drive, Dropbox, OneDrive.' },
  // FILE_ATTACH_IMPORT_SCENARIOS
  'Массовый импорт файлов в лиды': { en: 'Bulk file import into leads', br: 'Importação em massa de arquivos para leads' },
  'Каждая строка прикрепляет файл к лиду по его ID.': { en: 'Each row attaches a file to a lead by its ID.', br: 'Cada linha anexa um arquivo a um lead pelo seu ID.' },
  'ID': { en: 'ID', br: 'ID' },
  'FILE_URL': { en: 'FILE_URL', br: 'FILE_URL' },
  'Прикрепляет файл к полю типа «Файл» существующего лида по ID.': { en: 'Attaches the file to a "File" type field of an existing lead by ID.', br: 'Anexa o arquivo a um campo do tipo "Arquivo" de um lead existente pelo ID.' },
  'Массовый импорт файлов в контакты': { en: 'Bulk file import into contacts', br: 'Importação em massa de arquivos para contatos' },
  'Каждая строка прикрепляет файл к контакту по его ID.': { en: 'Each row attaches a file to a contact by its ID.', br: 'Cada linha anexa um arquivo a um contato pelo seu ID.' },
  'Прикрепляет файл к полю типа «Файл» существующего контакта по ID.': { en: 'Attaches the file to a "File" type field of an existing contact by ID.', br: 'Anexa o arquivo a um campo do tipo "Arquivo" de um contato existente pelo ID.' },
  'Массовый импорт файлов в компании': { en: 'Bulk file import into companies', br: 'Importação em massa de arquivos para empresas' },
  'Каждая строка прикрепляет файл к компании по её ID.': { en: 'Each row attaches a file to a company by its ID.', br: 'Cada linha anexa um arquivo a uma empresa pelo seu ID.' },
  'Прикрепляет файл к полю типа «Файл» существующей компании по ID.': { en: 'Attaches the file to a "File" type field of an existing company by ID.', br: 'Anexa o arquivo a um campo do tipo "Arquivo" de uma empresa existente pelo ID.' },
  'Массовый импорт файлов в сделки': { en: 'Bulk file import into deals', br: 'Importação em massa de arquivos para negócios' },
  'Каждая строка прикрепляет файл к сделке по её ID.': { en: 'Each row attaches a file to a deal by its ID.', br: 'Cada linha anexa um arquivo a um negócio pelo seu ID.' },
  'Прикрепляет файл к полю типа «Файл» существующей сделки по ID.': { en: 'Attaches the file to a "File" type field of an existing deal by ID.', br: 'Anexa o arquivo a um campo do tipo "Arquivo" de um negócio existente pelo ID.' },
  // misc last-resort fallbacks
  'Поле': { en: 'Field', br: 'Campo' },
  'Связанная запись': { en: 'Linked record', br: 'Registro vinculado' },
  'Связанные записи': { en: 'Linked records', br: 'Registros vinculados' },
  'Без описания': { en: 'No description', br: 'Sem descrição' },
  // roleLabels
  'Оператор': { en: 'Operator', br: 'Operador' },
  'Только просмотр': { en: 'View only', br: 'Somente visualização' },
  // throw messages
  'Укажите корректный Bitrix user ID': { en: 'Enter a valid Bitrix user ID', br: 'Insira um ID de usuário Bitrix válido' },
  'Выберите корректную роль': { en: 'Select a valid role', br: 'Selecione uma função válida' },
}

function localizeRu(text) {
  if (importerUiLocale === 'ru' || !text) return text
  const m = _RU_TEXT_I18N[String(text).trim()]
  return m ? (m[importerUiLocale] || text) : text
}

export const EMPTY_MAPPING_SELECT_VALUE = '__skip_import__'
export const SUPPORTED_DEDUP_FIELDS = ['EMAIL', 'PHONE', 'TITLE']  // legacy list kept for reference
const _DEDUP_FIELD_RE = /^[A-Za-z][A-Za-z0-9_]*$/
export const SUPPORTED_DEDUP_STRATEGIES = ['create', 'skip', 'update', 'ask']
const IMPORT_MODE_OPTIONS = [
  {
    value: 'simple',
    label: 'Простой импорт',
    description: 'Только файл, сущность, простое сопоставление полей и запуск импорта.',
  },
  {
    value: 'advanced',
    label: 'Расширенный импорт',
    description: 'Шаблоны сопоставления, расширенная настройка дублей и детальный отчёт по каждой строке.',
  },
]
const IMPORT_MODE_META = {
  simple: {
    value: 'simple',
    label: 'Простой импорт',
    description: 'Только файл, сущность, простое сопоставление полей и запуск импорта.',
    hidesAdvancedTools: true,
    allowsPerRowDedupDecisions: false,
  },
  advanced: {
    value: 'advanced',
    label: 'Расширенный импорт',
    description: 'Шаблоны сопоставления, расширенная настройка дублей и детальный отчёт по каждой строке.',
    hidesAdvancedTools: false,
    allowsPerRowDedupDecisions: true,
  },
}
const SIMPLE_MODE_DEDUP_UNSUPPORTED_TYPES = new Set([
  'task',
  'task_comment',
  'task_checklist_item',
  'task_attachment',
  'crm_files_lead',
  'crm_files_contact',
  'crm_files_company',
  'crm_files_deal',
  'crm_activity',
  'crm_note',
])
export const ASSIGNABLE_IMPORTER_ROLES = ['operator', 'viewer']
export const IMPORTER_PERMISSION_CODES = [
  'roles.manage',
  'templates.manage',
  'sessions.create',
  'sessions.edit_own',
  'sessions.view',
  'sessions.run',
  'sessions.cancel',
  'reports.view',
]
export const SUPPORTED_IMPORT_ENTITIES = [
  { value: 'lead', label: 'Лиды' },
  { value: 'contact', label: 'Контакты' },
  { value: 'company', label: 'Компании' },
  { value: 'deal', label: 'Сделки' },
  { value: 'smart_process', label: 'Смарт-процессы' },
  { value: 'crm_activity', label: 'Встречи/Звонки CRM' },
  { value: 'crm_note', label: 'Комментарии CRM' },
  { value: 'linked_company_contact', label: 'Компания + Контакт' },
  { value: 'linked_company_deal', label: 'Компания + Сделка' },
  { value: 'linked_contact_company', label: 'Контакт + Компания' },
  { value: 'linked_contact_deal', label: 'Контакт + Сделка' },
  { value: 'linked_deal_company', label: 'Сделка + Компания' },
  { value: 'linked_deal_contact', label: 'Сделка + Контакт' },
  { value: 'task', label: 'Задачи' },
  { value: 'task_comment', label: 'Комментарии задач' },
  { value: 'task_checklist_item', label: 'Чек-листы задач' },
  { value: 'task_attachment', label: 'Вложения задач' },
  { value: 'user', label: 'Пользователи' },
  { value: 'department', label: 'Отделы' },
]
const IMPORT_ENTITY_LABELS = new Map(
  SUPPORTED_IMPORT_ENTITIES.map((entity) => [String(entity.value || ''), String(entity.label || '')]),
)

function translateImportEntityLabel(value, fallback) {
  return translateImporterUi(`importer.entities.${String(value || '').trim()}`, null, fallback)
}
const TASK_IMPORT_FAMILY_LABEL = 'Импорт в задачи'
const CRM_IMPORT_FAMILY_LABEL = 'CRM-сущности'
const LINKED_IMPORT_FAMILY_LABEL = 'Связанный импорт'
const HR_IMPORT_FAMILY_LABEL = 'Пользователи и отделы'
const TASK_IMPORT_SCENARIOS = {
  task: {
    value: 'task',
    label: 'Задачи',
    family: 'task',
    title: 'Задачи и подзадачи',
    description: 'Каждая строка создаёт задачу или подзадачу.',
    minimumFields: ['TITLE', 'RESPONSIBLE_ID или исполнитель по умолчанию'],
    destinationLabel: 'Создаёт отдельную задачу. Для подзадач используйте PARENT_ID.',
    guide: {
      title: 'Импорт задач и подзадач',
      description: 'Каждая строка создаёт отдельную задачу. Для подзадач можно указать родительскую задачу через PARENT_ID.',
      highlights: [
        'Минимум для импорта: TITLE и RESPONSIBLE_ID или выбранный исполнитель по умолчанию.',
        'Если нужен внешний ключ для последующих связей, добавьте XML_ID.',
        'PARENT_ID принимает Bitrix ID задачи или XML_ID.',
      ],
      exampleColumns: ['TITLE', 'RESPONSIBLE_ID', 'XML_ID', 'PARENT_ID'],
    },
  },
  task_comment: {
    value: 'task_comment',
    label: 'Комментарии задач',
    family: 'task',
    title: 'Сообщения в чат задачи',
    description: 'Каждая строка отправляет одно сообщение в чат выбранной задачи.',
    minimumFields: ['TASK_ID', 'AUTHOR_ID или пользователь по умолчанию', 'POST_MESSAGE'],
    destinationLabel: 'Импортирует запись внутрь существующей задачи по TASK_ID.',
    guide: {
      title: 'Импорт сообщений в чат задачи',
      description: 'Каждая строка отправляет одно сообщение в чат выбранной задачи.',
      highlights: [
        'Минимум для импорта: TASK_ID, POST_MESSAGE и AUTHOR_ID или выбранный пользователь по умолчанию.',
        'TASK_ID можно передавать как Bitrix ID задачи или XML_ID.',
        'Если AUTHOR_ID указан в файле, он имеет приоритет над пользователем по умолчанию.',
      ],
      exampleColumns: ['TASK_ID', 'AUTHOR_ID', 'POST_MESSAGE'],
    },
  },
  task_checklist_item: {
    value: 'task_checklist_item',
    label: 'Чек-листы задач',
    family: 'task',
    title: 'Чек-листы в задачи',
    description: 'Каждая строка создаёт один пункт чек-листа в выбранной задаче.',
    minimumFields: ['TASK_ID', 'TITLE'],
    destinationLabel: 'Добавляет пункт чек-листа в существующую задачу по TASK_ID.',
    guide: {
      title: 'Импорт чек-листов в задачи',
      description: 'Каждая строка создаёт один пункт чек-листа в выбранной задаче.',
      highlights: [
        'Минимум для импорта: TASK_ID и TITLE.',
        'TASK_ID можно передавать как Bitrix ID задачи или XML_ID.',
        'IS_COMPLETE позволяет сразу отметить пункт выполненным.',
      ],
      exampleColumns: ['TASK_ID', 'TITLE', 'IS_COMPLETE'],
    },
  },
  task_attachment: {
    value: 'task_attachment',
    label: 'Вложения задач',
    family: 'task',
    title: 'Массовые вложения в задачи',
    description: 'Один файл прикрепляется ко всем найденным задачам по выбранному фильтру.',
    minimumFields: ['Фильтр задач', 'Файл-вложение'],
    destinationLabel: 'Находит задачи по фильтру и прикрепляет к каждой выбранный файл.',
    guide: {
      title: 'Массовое добавление вложений в задачи',
      description: 'Настройте фильтр задач, загрузите один файл и прикрепите его ко всем найденным задачам.',
      highlights: [
        'Excel-файл здесь не нужен: сценарий работает по фильтру задач.',
        'Один загруженный файл будет добавлен во все найденные задачи.',
        'Перед запуском можно проверить выборку и количество найденных задач.',
      ],
      exampleColumns: [],
    },
  },
}
const CRM_IMPORT_SCENARIOS = {
  crm_activity: {
    value: 'crm_activity',
    label: 'Встречи/Звонки CRM',
    family: 'crm',
    title: 'Импорт встреч/звонков CRM',
    description: 'Каждая строка создаёт отдельную активность CRM для существующей записи.',
    minimumFields: ['OWNER_TYPE_ID', 'OWNER_ID', 'TYPE_ID', 'SUBJECT'],
    destinationLabel: 'Импортирует активность в таймлайн выбранной CRM-записи.',
    guide: {
      title: 'Импорт встреч/звонков CRM',
      description: 'Каждая строка создаёт отдельную активность CRM для существующей записи.',
      highlights: [
        'Минимум для импорта: OWNER_TYPE_ID, OWNER_ID, TYPE_ID и SUBJECT.',
        'Для звонков и email обязательно заполните COMMUNICATIONS_VALUE телефоном или email.',
        'OWNER_TYPE_ID принимает тип сущности CRM: 1 — лид, 2 — сделка, 3 — контакт, 4 — компания.',
      ],
      exampleColumns: ['OWNER_TYPE_ID', 'OWNER_ID', 'TYPE_ID', 'SUBJECT', 'COMMUNICATIONS_VALUE'],
    },
  },
  crm_note: {
    value: 'crm_note',
    label: 'Комментарии CRM',
    family: 'crm',
    title: 'Импорт комментариев CRM',
    description: 'Каждая строка добавляет комментарий в таймлайн существующей CRM-записи.',
    minimumFields: ['ENTITY_TYPE', 'ENTITY_ID', 'COMMENT'],
    destinationLabel: 'Импортирует комментарий напрямую в таймлайн выбранной CRM-сущности.',
    guide: {
      title: 'Импорт комментариев CRM',
      description: 'Каждая строка добавляет комментарий в таймлайн существующей CRM-записи.',
      highlights: [
        'Минимум для импорта: ENTITY_TYPE, ENTITY_ID и COMMENT.',
        'ENTITY_TYPE можно передавать как код сущности: lead, contact, company или deal.',
        'Комментарий попадёт в таймлайн записи как обычная заметка CRM.',
      ],
      exampleColumns: ['ENTITY_TYPE', 'ENTITY_ID', 'COMMENT', 'CREATED_TIME'],
    },
  },
}
const CRM_IMPORT_SCENARIO_GUIDES = {
  contact: {
    title: 'Импорт контактов',
    description: 'Каждая строка создаёт или обновляет отдельный контакт в CRM.',
    highlights: [
      'Название компании в обычном импорте контактов не создаёт связь автоматически.',
      'Для привязки к существующей компании используйте поле COMPANY_ID и передавайте Bitrix24 ID компании.',
      'Если в исходном файле есть только название компании, используйте тип импорта «Компания + Контакт».',
    ],
    exampleColumns: ['NAME', 'LAST_NAME', 'PHONE', 'EMAIL', 'COMPANY_ID'],
  },
}
const HR_IMPORT_SCENARIOS = {
  user: {
    value: 'user',
    label: 'Пользователи',
    family: 'hr',
    title: 'Пользователи портала',
    description: 'Каждая строка создаёт или обновляет сотрудника портала Bitrix24.',
    minimumFields: ['NAME', 'EMAIL'],
    destinationLabel: 'Создаёт нового пользователя или обновляет существующего по EMAIL.',
    guide: {
      title: 'Импорт пользователей',
      description: 'Каждая строка файла создаёт нового сотрудника или обновляет существующего.',
      highlights: [
        'Минимум для создания: NAME и EMAIL.',
        'Для обновления существующих пользователей выберите стратегию дублей «Обновить» и укажите EMAIL как ключ.',
        'UF_DEPARTMENT принимает числовой ID отдела, несколько отделов — через запятую.',
        'ACTIVE: «Да» / «1» — активен, «Нет» / «0» — заблокирован.',
      ],
      exampleColumns: ['NAME', 'LAST_NAME', 'EMAIL', 'WORK_POSITION', 'UF_DEPARTMENT'],
    },
  },
  department: {
    value: 'department',
    label: 'Отделы',
    family: 'hr',
    title: 'Организационная структура',
    description: 'Каждая строка создаёт или обновляет отдел в структуре компании.',
    minimumFields: ['NAME'],
    destinationLabel: 'Создаёт отдел или обновляет существующий по названию.',
    guide: {
      title: 'Импорт отделов',
      description: 'Каждая строка создаёт отдел или обновляет существующий по точному совпадению названия.',
      highlights: [
        'Минимум для создания: NAME (название отдела).',
        'PARENT — ID родительского отдела для построения иерархии.',
        'UF_HEAD — ID пользователя Bitrix24, который станет руководителем отдела.',
        'Для обновления выберите стратегию дублей «Обновить» и «Название» как ключ.',
      ],
      exampleColumns: ['NAME', 'PARENT', 'UF_HEAD', 'SORT'],
    },
  },
}

export const LINKED_IMPORT_SCENARIOS = {
  linked_company_contact: {
    value: 'linked_company_contact',
    label: 'Компания + Контакт',
    family: 'linked',
    primaryEntityType: 'company',
    secondaryEntityType: 'contact',
    linkedEntities: [
      {
        id: 'company',
        label: 'Компания',
        sourceEntityType: 'company',
        prefix: 'COMPANY__',
      },
      {
        id: 'contact',
        label: 'Контакт',
        sourceEntityType: 'contact',
        prefix: 'CONTACT__',
      },
    ],
    title: 'Связанный импорт компании и контакта',
    description: 'Каждая строка создаёт или обновляет компанию и контакт с автоматической привязкой.',
    minimumFields: ['COMPANY__TITLE', 'CONTACT__NAME или CONTACT__LAST_NAME'],
    destinationLabel: 'Сначала обрабатывает компанию, затем контакт и связывает их автоматически.',
    guide: {
      title: 'Связанный импорт компании и контакта',
      description: 'Одна строка Excel создаёт или обновляет компанию и связанный с ней контакт.',
      highlights: [
        'Компания и контакт загружаются из одной строки и связываются автоматически.',
        'Для компании используйте колонки с префиксом COMPANY__, для контакта с префиксом CONTACT__.',
        'Если в строке заполнена только одна часть, импортируется только она.',
      ],
      exampleColumns: ['COMPANY__TITLE', 'COMPANY__PHONE', 'CONTACT__NAME', 'CONTACT__LAST_NAME', 'CONTACT__EMAIL'],
    },
  },
  linked_company_deal: {
    value: 'linked_company_deal',
    label: 'Компания + Сделка',
    family: 'linked',
    primaryEntityType: 'company',
    secondaryEntityType: 'deal',
    linkedEntities: [
      {
        id: 'company',
        label: 'Компания',
        sourceEntityType: 'company',
        prefix: 'COMPANY__',
      },
      {
        id: 'deal',
        label: 'Сделка',
        sourceEntityType: 'deal',
        prefix: 'DEAL__',
      },
    ],
    title: 'Связанный импорт компании и сделки',
    description: 'Каждая строка создаёт или обновляет компанию и связанную с ней сделку.',
    minimumFields: ['COMPANY__TITLE', 'DEAL__TITLE'],
    destinationLabel: 'Сначала обрабатывает компанию, затем создаёт или обновляет сделку и связывает её с компанией.',
    guide: {
      title: 'Связанный импорт компании и сделки',
      description: 'Одна строка Excel создаёт или обновляет компанию и связанную с ней сделку.',
      highlights: [
        'Компания и сделка загружаются из одной строки и связываются автоматически.',
        'Для компании используйте колонки с префиксом COMPANY__, для сделки с префиксом DEAL__.',
        'Если для сделки нужны суммы и этапы, используйте DEAL__OPPORTUNITY, DEAL__CURRENCY_ID и DEAL__STAGE_ID.',
      ],
      exampleColumns: ['COMPANY__TITLE', 'COMPANY__PHONE', 'DEAL__TITLE', 'DEAL__OPPORTUNITY', 'DEAL__CURRENCY_ID', 'DEAL__STAGE_ID'],
    },
  },
  linked_contact_company: {
    value: 'linked_contact_company',
    label: 'Контакт + Компания',
    family: 'linked',
    primaryEntityType: 'contact',
    secondaryEntityType: 'company',
    linkedEntities: [
      {
        id: 'contact',
        label: 'Контакт',
        sourceEntityType: 'contact',
        prefix: 'CONTACT__',
      },
      {
        id: 'company',
        label: 'Компания',
        sourceEntityType: 'company',
        prefix: 'COMPANY__',
      },
    ],
    title: 'Связанный импорт контакта и компании',
    description: 'Каждая строка создаёт или обновляет контакт и компанию с автоматической привязкой.',
    minimumFields: ['CONTACT__NAME или CONTACT__LAST_NAME', 'COMPANY__TITLE'],
    destinationLabel: 'Сначала обрабатывает контакт, затем создаёт или обновляет компанию и связывает её с контактом.',
    guide: {
      title: 'Связанный импорт контакта и компании',
      description: 'Одна строка Excel создаёт или обновляет контакт и связанную с ним компанию.',
      highlights: [
        'Контакт и компания загружаются из одной строки и связываются автоматически.',
        'Для контакта используйте колонки с префиксом CONTACT__, для компании с префиксом COMPANY__.',
        'Для нескольких компаний у одного контакта повторяйте строки с одним CONTACT__EXTERNAL_KEY.',
      ],
      exampleColumns: ['CONTACT__EXTERNAL_KEY', 'CONTACT__NAME', 'CONTACT__LAST_NAME', 'COMPANY__TITLE', 'COMPANY__PHONE', 'COMPANY__EMAIL'],
    },
  },
  linked_contact_deal: {
    value: 'linked_contact_deal',
    label: 'Контакт + Сделка',
    family: 'linked',
    primaryEntityType: 'contact',
    secondaryEntityType: 'deal',
    linkedEntities: [
      {
        id: 'contact',
        label: 'Контакт',
        sourceEntityType: 'contact',
        prefix: 'CONTACT__',
      },
      {
        id: 'deal',
        label: 'Сделка',
        sourceEntityType: 'deal',
        prefix: 'DEAL__',
      },
    ],
    title: 'Связанный импорт контакта и сделки',
    description: 'Каждая строка создаёт или обновляет контакт и связанную с ним сделку.',
    minimumFields: ['CONTACT__NAME или CONTACT__LAST_NAME', 'DEAL__TITLE'],
    destinationLabel: 'Сначала обрабатывает контакт, затем создаёт или обновляет сделку и связывает её с контактом.',
    guide: {
      title: 'Связанный импорт контакта и сделки',
      description: 'Одна строка Excel создаёт или обновляет контакт и связанную с ним сделку.',
      highlights: [
        'Контакт и сделка загружаются из одной строки и связываются автоматически.',
        'Для контакта используйте колонки с префиксом CONTACT__, для сделки с префиксом DEAL__.',
        'Если для сделки нужны суммы и этапы, используйте DEAL__OPPORTUNITY, DEAL__CURRENCY_ID и DEAL__STAGE_ID.',
      ],
      exampleColumns: ['CONTACT__NAME', 'CONTACT__LAST_NAME', 'CONTACT__PHONE', 'DEAL__TITLE', 'DEAL__OPPORTUNITY', 'DEAL__STAGE_ID'],
    },
  },
  linked_deal_company: {
    value: 'linked_deal_company',
    label: 'Сделка + Компания',
    family: 'linked',
    primaryEntityType: 'deal',
    secondaryEntityType: 'company',
    linkedEntities: [
      {
        id: 'deal',
        label: 'Сделка',
        sourceEntityType: 'deal',
        prefix: 'DEAL__',
      },
      {
        id: 'company',
        label: 'Компания',
        sourceEntityType: 'company',
        prefix: 'COMPANY__',
      },
    ],
    title: 'Связанный импорт сделки и компании',
    description: 'Каждая строка создаёт или обновляет сделку и связанную с ней компанию.',
    minimumFields: ['DEAL__TITLE', 'COMPANY__TITLE'],
    destinationLabel: 'Сначала обрабатывает сделку, затем создаёт или обновляет компанию и привязывает её к сделке.',
    guide: {
      title: 'Связанный импорт сделки и компании',
      description: 'Одна строка Excel создаёт или обновляет сделку и связанную с ней компанию.',
      highlights: [
        'Сделка и компания загружаются из одной строки и связываются автоматически.',
        'Для сделки используйте колонки с префиксом DEAL__, для компании с префиксом COMPANY__.',
        'У одной сделки может быть только одна компания, поэтому в шаблоне достаточно данных самой сделки и компании.',
      ],
      exampleColumns: ['DEAL__TITLE', 'DEAL__OPPORTUNITY', 'DEAL__CURRENCY_ID', 'DEAL__STAGE_ID', 'COMPANY__TITLE', 'COMPANY__PHONE', 'COMPANY__EMAIL'],
    },
  },
  linked_deal_contact: {
    value: 'linked_deal_contact',
    label: 'Сделка + Контакт',
    family: 'linked',
    primaryEntityType: 'deal',
    secondaryEntityType: 'contact',
    linkedEntities: [
      {
        id: 'deal',
        label: 'Сделка',
        sourceEntityType: 'deal',
        prefix: 'DEAL__',
      },
      {
        id: 'contact',
        label: 'Контакт',
        sourceEntityType: 'contact',
        prefix: 'CONTACT__',
      },
    ],
    title: 'Связанный импорт сделки и контакта',
    description: 'Каждая строка создаёт или обновляет сделку и привязывает к ней контакт.',
    minimumFields: ['DEAL__TITLE', 'CONTACT__NAME или CONTACT__LAST_NAME'],
    destinationLabel: 'Сначала обрабатывает сделку, затем создаёт или обновляет контакт и привязывает его к сделке.',
    guide: {
      title: 'Связанный импорт сделки и контакта',
      description: 'Одна строка Excel создаёт или обновляет сделку и связанный с ней контакт.',
      highlights: [
        'Сделка и контакт загружаются из одной строки и связываются автоматически.',
        'Для нескольких контактов к одной сделке повторяйте строки с одним DEAL__EXTERNAL_KEY.',
        'Для сделки используйте колонки с префиксом DEAL__, для контакта с префиксом CONTACT__.',
      ],
      exampleColumns: ['DEAL__EXTERNAL_KEY', 'DEAL__TITLE', 'DEAL__OPPORTUNITY', 'CONTACT__NAME', 'CONTACT__LAST_NAME', 'CONTACT__EMAIL'],
    },
  },
}

function localizeImportMode(meta) {
  return {
    ...meta,
    label: translateImporterUi(`importer.modes.${meta.value}_label`, null, meta.label),
    description: translateImporterUi(`importer.modes.${meta.value}_desc`, null, meta.description),
  }
}

export function buildImportModeOptions() {
  return IMPORT_MODE_OPTIONS.map((item) => localizeImportMode(item))
}

export function getImportModeMeta(mode) {
  const normalizedMode = String(mode || '').trim().toLowerCase()
  const selectedMode = Object.hasOwn(IMPORT_MODE_META, normalizedMode) ? normalizedMode : 'advanced'
  return localizeImportMode(IMPORT_MODE_META[selectedMode])
}

export function buildSimpleDedupPreset({ entityType, mappingRows } = {}) {
  const normalizedEntityType = String(entityType || '').trim().toLowerCase()
  if (!normalizedEntityType || SIMPLE_MODE_DEDUP_UNSUPPORTED_TYPES.has(normalizedEntityType)) {
    return {
      strategy: 'create',
      condition: 'any',
      fields: [],
      available: false,
    }
  }

  // Прямое сопоставление колонки с полем «ID записи Bitrix24» (без префикса связанного
  // импорта) означает точечное обновление существующих записей по их ID.
  const hasDirectIdKey = (Array.isArray(mappingRows) ? mappingRows : [])
    .some((row) => String(row?.targetFieldId || '').trim().toUpperCase() === 'ID')
  if (hasDirectIdKey) {
    return {
      strategy: 'update',
      condition: 'any',
      fields: ['ID'],
      available: true,
      matchById: true,
    }
  }

  const mappedFields = Array.from(new Set(
    (Array.isArray(mappingRows) ? mappingRows : [])
      .map((row) => String(row?.targetFieldId || '').trim().toUpperCase())
      .map((fieldId) => fieldId.includes('__') ? fieldId.split('__').pop() : fieldId)
      .filter(Boolean),
  ))
  const recommendedFields = SUPPORTED_DEDUP_FIELDS.filter((fieldId) => mappedFields.includes(fieldId))

  return {
    strategy: recommendedFields.length ? 'update' : 'create',
    condition: 'any',
    fields: recommendedFields,
    available: recommendedFields.length > 0,
    matchById: false,
  }
}

const LINKED_ENTITY_FIELD_PREFIXES = {
  company: 'COMPANY__',
  contact: 'CONTACT__',
  deal: 'DEAL__',
}
const LINKED_FIELD_PREFIX_LABELS = {
  COMPANY__: 'Компания',
  CONTACT__: 'Контакт',
  DEAL__: 'Сделка',
}
const LINKED_FIELD_PREFIX_I18N = {
  COMPANY__: 'importer.entities.company_single',
  CONTACT__: 'importer.entities.contact_single',
  DEAL__: 'importer.entities.deal_single',
}

const LINKED_ENTITY_DISPLAY_META = {
  company: {
    singular: 'Компания',
    plural: 'Компании',
    emptyTitle: 'Без названия',
  },
  contact: {
    singular: 'Контакт',
    plural: 'Контакты',
    emptyTitle: 'Без имени',
  },
  deal: {
    singular: 'Сделка',
    plural: 'Сделки',
    emptyTitle: 'Без названия',
  },
}
const LINKED_ENTITY_OPTION_META = {
  company: { value: 'company', label: 'Компания' },
  contact: { value: 'contact', label: 'Контакт' },
  deal: { value: 'deal', label: 'Сделка' },
}

export const FILE_ATTACH_IMPORT_SCENARIOS = {
  crm_files_lead: {
    value: 'crm_files_lead',
    label: 'Лиды',
    family: 'crm_files',
    entityLabel: 'Лид',
    title: 'Массовый импорт файлов в лиды',
    description: 'Каждая строка прикрепляет файл к лиду по его ID.',
    minimumFields: ['ID', 'FILE_URL'],
    destinationLabel: 'Прикрепляет файл к полю типа «Файл» существующего лида по ID.',
  },
  crm_files_contact: {
    value: 'crm_files_contact',
    label: 'Контакты',
    family: 'crm_files',
    entityLabel: 'Контакт',
    title: 'Массовый импорт файлов в контакты',
    description: 'Каждая строка прикрепляет файл к контакту по его ID.',
    minimumFields: ['ID', 'FILE_URL'],
    destinationLabel: 'Прикрепляет файл к полю типа «Файл» существующего контакта по ID.',
  },
  crm_files_company: {
    value: 'crm_files_company',
    label: 'Компании',
    family: 'crm_files',
    entityLabel: 'Компания',
    title: 'Массовый импорт файлов в компании',
    description: 'Каждая строка прикрепляет файл к компании по её ID.',
    minimumFields: ['ID', 'FILE_URL'],
    destinationLabel: 'Прикрепляет файл к полю типа «Файл» существующей компании по ID.',
  },
  crm_files_deal: {
    value: 'crm_files_deal',
    label: 'Сделки',
    family: 'crm_files',
    entityLabel: 'Сделка',
    title: 'Массовый импорт файлов в сделки',
    description: 'Каждая строка прикрепляет файл к сделке по её ID.',
    minimumFields: ['ID', 'FILE_URL'],
    destinationLabel: 'Прикрепляет файл к полю типа «Файл» существующей сделки по ID.',
  },
}

const FILE_ATTACH_IMPORT_FAMILY_LABEL = 'Импорт файлов в CRM'

export function buildFileAttachEntityOptions() {
  return Object.values(FILE_ATTACH_IMPORT_SCENARIOS).map((scenario) => ({
    value: scenario.value,
    label: translateImporterUi(
      `importer.entities.${String(scenario.value || '').replace(/^crm_files_/, '')}_single`,
      null,
      scenario.entityLabel,
    ),
  }))
}

function isTaskImportEntity(entityType) {
  return Object.hasOwn(TASK_IMPORT_SCENARIOS, String(entityType || '').trim())
}

export function isLinkedImportEntityType(entityType) {
  return Object.hasOwn(LINKED_IMPORT_SCENARIOS, String(entityType || '').trim())
}

function isHrImportEntity(entityType) {
  return Object.hasOwn(HR_IMPORT_SCENARIOS, String(entityType || '').trim())
}

function isFileAttachEntity(entityType) {
  return Object.hasOwn(FILE_ATTACH_IMPORT_SCENARIOS, String(entityType || '').trim())
}

export function buildImportScenarioSections() {
  const crmItems = SUPPORTED_IMPORT_ENTITIES
    .filter((entity) => !isTaskImportEntity(entity?.value) && !isLinkedImportEntityType(entity?.value) && !isHrImportEntity(entity?.value))
    .map((entity) => ({
      value: String(entity?.value || ''),
      label: translateImportEntityLabel(entity?.value, String(entity?.label || '')),
      family: 'crm',
    }))

  const taskItems = Object.values(TASK_IMPORT_SCENARIOS).map((scenario) => ({
    value: scenario.value,
    label: translateImportEntityLabel(scenario.value, scenario.label),
    family: scenario.family,
  }))
  const linkedItems = Object.values(LINKED_IMPORT_SCENARIOS).map((scenario) => ({
    value: scenario.value,
    label: translateImportEntityLabel(scenario.value, scenario.label),
    family: scenario.family,
  }))
  const hrItems = Object.values(HR_IMPORT_SCENARIOS).map((scenario) => ({
    value: scenario.value,
    label: translateImportEntityLabel(scenario.value, scenario.label),
    family: scenario.family,
  }))

  return [
    {
      id: 'crm',
      title: translateImporterUi('importer.families.crm_title', null, CRM_IMPORT_FAMILY_LABEL),
      description: translateImporterUi('importer.families.crm_desc', null, 'Прямой импорт в стандартные CRM-разделы.'),
      items: crmItems,
    },
    {
      id: 'task',
      title: translateImporterUi('importer.families.task_title', null, TASK_IMPORT_FAMILY_LABEL),
      description: translateImporterUi('importer.families.task_desc', null, 'Выберите, что импортировать в задачи.'),
      items: taskItems,
    },
    {
      id: 'linked',
      title: translateImporterUi('importer.families.linked_title', null, LINKED_IMPORT_FAMILY_LABEL),
      description: translateImporterUi('importer.families.linked_desc', null, 'Одна строка Excel создаёт и связывает несколько сущностей.'),
      items: linkedItems,
    },
    {
      id: 'hr',
      title: translateImporterUi('importer.families.hr_title', null, HR_IMPORT_FAMILY_LABEL),
      description: translateImporterUi('importer.families.hr_desc', null, 'Импорт пользователей и организационной структуры.'),
      items: hrItems,
    },
  ]
}

export function buildScenarioSelectionSummary(entityType) {
  const normalizedEntityType = String(entityType || '').trim()
  const taskScenario = TASK_IMPORT_SCENARIOS[normalizedEntityType]
  if (taskScenario) {
    return {
      family: 'task',
      familyLabel: translateImporterUi('importer.families.task_title', null, TASK_IMPORT_FAMILY_LABEL),
      selectedLabel: translateImportEntityLabel(normalizedEntityType, taskScenario.label),
      title: localizeRu(taskScenario.title),
      description: localizeRu(taskScenario.description),
      minimumFields: taskScenario.minimumFields.map((value) => localizeRu(value)),
      destinationLabel: localizeRu(taskScenario.destinationLabel),
    }
  }

  const crmScenario = CRM_IMPORT_SCENARIOS[normalizedEntityType]
  if (crmScenario) {
    return {
      family: 'crm',
      familyLabel: translateImporterUi('importer.families.crm_title', null, CRM_IMPORT_FAMILY_LABEL),
      selectedLabel: translateImportEntityLabel(normalizedEntityType, crmScenario.label),
      title: localizeRu(crmScenario.title),
      description: localizeRu(crmScenario.description),
      minimumFields: crmScenario.minimumFields.map((value) => localizeRu(value)),
      destinationLabel: localizeRu(crmScenario.destinationLabel),
    }
  }

  const linkedScenario = LINKED_IMPORT_SCENARIOS[normalizedEntityType]
  if (linkedScenario) {
    return {
      family: 'linked',
      familyLabel: translateImporterUi('importer.families.linked_title', null, LINKED_IMPORT_FAMILY_LABEL),
      selectedLabel: translateImportEntityLabel(normalizedEntityType, linkedScenario.label),
      title: localizeRu(linkedScenario.title),
      description: localizeRu(linkedScenario.description),
      minimumFields: linkedScenario.minimumFields.map((value) => localizeRu(value)),
      destinationLabel: localizeRu(linkedScenario.destinationLabel),
    }
  }

  const hrScenario = HR_IMPORT_SCENARIOS[normalizedEntityType]
  if (hrScenario) {
    return {
      family: 'hr',
      familyLabel: translateImporterUi('importer.families.hr_title', null, HR_IMPORT_FAMILY_LABEL),
      selectedLabel: translateImportEntityLabel(normalizedEntityType, hrScenario.label),
      title: localizeRu(hrScenario.title),
      description: localizeRu(hrScenario.description),
      minimumFields: hrScenario.minimumFields.map((value) => localizeRu(value)),
      destinationLabel: localizeRu(hrScenario.destinationLabel),
    }
  }

  const fileAttachScenario = FILE_ATTACH_IMPORT_SCENARIOS[normalizedEntityType]
  if (fileAttachScenario) {
    return {
      family: 'crm_files',
      familyLabel: translateImporterUi('importer.families.crm_files_title', null, FILE_ATTACH_IMPORT_FAMILY_LABEL),
      selectedLabel: translateImportEntityLabel(normalizedEntityType.replace(/^crm_files_/, ''), fileAttachScenario.label),
      title: localizeRu(fileAttachScenario.title),
      description: localizeRu(fileAttachScenario.description),
      minimumFields: fileAttachScenario.minimumFields.map((value) => localizeRu(value)),
      destinationLabel: localizeRu(fileAttachScenario.destinationLabel),
    }
  }

  const selectedLabel = translateImportEntityLabel(normalizedEntityType, getImportEntityLabel(normalizedEntityType))
  return {
    family: 'crm',
    familyLabel: translateImporterUi('importer.families.crm_title', null, CRM_IMPORT_FAMILY_LABEL),
    selectedLabel,
    title: selectedLabel,
    description: localizeRu('Каждая строка создаёт или обновляет отдельную CRM-запись в выбранном разделе.'),
    minimumFields: [],
    destinationLabel: localizeRu('Импортирует записи напрямую в выбранную CRM-сущность.'),
  }
}

export function buildLinkedPrimaryEntityOptions() {
  return Array.from(new Set(
    Object.values(LINKED_IMPORT_SCENARIOS)
      .map((scenario) => String(scenario?.primaryEntityType || '').trim())
      .filter(Boolean),
  )).map((entityType) => ({
    value: entityType,
    label: translateImporterUi(`importer.entities.${entityType}_single`, null, LINKED_ENTITY_OPTION_META[entityType]?.label || entityType),
  }))
}

export function buildLinkedSecondaryEntityOptions(primaryEntityType) {
  const normalizedPrimaryEntityType = String(primaryEntityType || '').trim()
  if (!normalizedPrimaryEntityType) {
    return []
  }

  return Object.values(LINKED_IMPORT_SCENARIOS)
    .filter((scenario) => String(scenario?.primaryEntityType || '').trim() === normalizedPrimaryEntityType)
    .map((scenario) => String(scenario?.secondaryEntityType || '').trim())
    .filter(Boolean)
    .map((entityType) => ({
      value: entityType,
      label: translateImporterUi(`importer.entities.${entityType}_single`, null, LINKED_ENTITY_OPTION_META[entityType]?.label || entityType),
    }))
}

export function resolveLinkedStrategyEntityType(primaryEntityType, secondaryEntityType) {
  const normalizedPrimaryEntityType = String(primaryEntityType || '').trim()
  const normalizedSecondaryEntityType = String(secondaryEntityType || '').trim()

  if (!normalizedPrimaryEntityType || !normalizedSecondaryEntityType) {
    return ''
  }

  const matchedScenario = Object.values(LINKED_IMPORT_SCENARIOS).find((scenario) => (
    String(scenario?.primaryEntityType || '').trim() === normalizedPrimaryEntityType
    && String(scenario?.secondaryEntityType || '').trim() === normalizedSecondaryEntityType
  ))
  return String(matchedScenario?.value || '').trim()
}

export function resolveLinkedStrategyPair(entityType) {
  const scenario = LINKED_IMPORT_SCENARIOS[String(entityType || '').trim()]
  if (!scenario) {
    return {
      primaryEntityType: '',
      secondaryEntityType: '',
    }
  }

  return {
    primaryEntityType: String(scenario.primaryEntityType || '').trim(),
    secondaryEntityType: String(scenario.secondaryEntityType || '').trim(),
  }
}

export function buildLinkedImportEntityGroups(entityType) {
  const normalizedEntityType = String(entityType || '').trim()
  const linkedScenario = LINKED_IMPORT_SCENARIOS[normalizedEntityType]
  if (!linkedScenario || !Array.isArray(linkedScenario.linkedEntities)) {
    return []
  }

  return linkedScenario.linkedEntities.map((item) => ({
    id: String(item?.id || ''),
    label: localizeRu(String(item?.label || '')),
    sourceEntityType: String(item?.sourceEntityType || ''),
    prefix: String(item?.prefix || ''),
  })).filter((item) => item.id && item.sourceEntityType && item.prefix)
}

export function buildExampleTemplateDownloadMeta(entityType) {
  const normalizedEntityType = String(entityType || '').trim()
  const summary = buildScenarioSelectionSummary(normalizedEntityType)

  if (normalizedEntityType === 'task_attachment') {
    return {
      title: translateImporterUi(
        'importer.template.file_card_title',
        { entity: summary.selectedLabel },
        `Файл для «${summary.selectedLabel}»`,
      ),
      description: translateImporterUi(
        'importer.template.file_card_description',
        null,
        'В этом режиме Excel-шаблон не нужен: настройте фильтр задач и загрузите один файл-вложение.',
      ),
      filename: 'task_attachment-import-example.xlsx',
    }
  }

  return {
    title: translateImporterUi(
      'importer.template.card_title',
      { entity: summary.selectedLabel },
      `Шаблон для «${summary.selectedLabel}»`,
    ),
    description: translateImporterUi(
      'importer.template.card_description',
      null,
      'Скачайте пример Excel с заголовками и одной тестовой строкой под выбранный импорт.',
    ),
    filename: `${normalizedEntityType || 'import'}-import-example.xlsx`,
  }
}

export function detectSourceFormat(filename) {
  const normalizedName = String(filename || '').trim().toLowerCase()
  if (normalizedName.endsWith('.xlsx')) {
    return 'xlsx'
  }
  if (normalizedName.endsWith('.xls')) {
    return 'xls'
  }
  if (normalizedName.endsWith('.csv')) {
    return 'csv'
  }
  return ''
}

function buildFieldMap(fields) {
  return new Map(
    (Array.isArray(fields) ? fields : [])
      .filter((field) => String(field?.id || '').trim().length > 0)
      .map((field) => [String(field?.id || ''), String(field?.title || '')]),
  )
}

function normalizeFieldType(fieldType) {
  return String(fieldType || 'string').trim().toLowerCase() || 'string'
}

export function buildFieldTypeLabel(fieldType, t = null) {
  const normalizedType = normalizeFieldType(fieldType)
  const i18nMap = {
    string: 'string', text: 'string',
    crm_status: 'crm_status',
    crm_category: 'crm_category',
    enumeration: 'enumeration', list: 'enumeration',
    boolean: 'boolean', bool: 'boolean',
    integer: 'integer', int: 'integer',
    double: 'double', float: 'double', money: 'double', number: 'double',
    date: 'date',
    datetime: 'datetime',
    crm_multifield: 'crm_multifield',
    phone: 'crm_multifield',
    email: 'crm_multifield',
    web: 'url',
    im: 'crm_multifield',
    file: 'file',
  }
  const i18nKey = i18nMap[normalizedType]
  if (t && i18nKey) {
    return t(`importer.field_types.${i18nKey}`)
  }
  const typeLabels = {
    string: 'Текст',
    text: 'Текст',
    crm_status: 'Статус',
    crm_category: 'Воронка',
    enumeration: 'Список',
    list: 'Список',
    boolean: 'Да/нет',
    bool: 'Да/нет',
    integer: 'Число',
    int: 'Число',
    double: 'Число',
    float: 'Число',
    money: 'Число',
    number: 'Число',
    date: 'Дата',
    datetime: 'Дата/время',
    crm_multifield: 'Контактное поле',
    phone: 'Телефон',
    email: 'Email',
    web: 'Сайт',
    im: 'Мессенджер',
    file: 'Файл',
  }

  const fallbackLabel = typeLabels[normalizedType] || normalizedType || 'Текст'
  if (i18nKey) {
    return translateImporterUi(`importer.field_types.${i18nKey}`, null, fallbackLabel)
  }
  return fallbackLabel
}

function buildAutoMatchLabel(matchType, t = null) {
  const normalizedMatchType = String(matchType || '').trim().toLowerCase()
  if (normalizedMatchType === 'exact') {
    return t ? t('importer.auto_match_type.exact') : translateImporterUi('importer.auto_match_type.exact', null, 'Точное')
  }
  if (normalizedMatchType === 'fuzzy') {
    return t ? t('importer.auto_match_type.fuzzy') : translateImporterUi('importer.auto_match_type.fuzzy', null, 'Похожее')
  }
  return ''
}

function buildAutoMatchReasonLabel(matchReason, t = null) {
  const normalizedMatchReason = String(matchReason || '').trim().toLowerCase()
  if (normalizedMatchReason === 'alias_rule') {
    return t ? t('importer.auto_match_reason.alias_rule') : translateImporterUi('importer.auto_match_reason.alias_rule', null, 'Пользовательское правило')
  }
  if (normalizedMatchReason === 'translit_alias') {
    return t ? t('importer.auto_match_reason.translit_alias') : translateImporterUi('importer.auto_match_reason.translit_alias', null, 'Транслит / синоним')
  }
  return ''
}

export function buildFieldGuidanceHints(field) {
  const fieldId = String(field?.id || '').trim().toUpperCase()
  const normalizedType = normalizeFieldType(field?.type)
  const hints = []

  if (fieldId === 'TASK_ID') {
    hints.push(localizeRu('Укажите задачу, в которую нужно импортировать запись.'))
    hints.push(localizeRu('Поддерживаются Bitrix ID задачи и внешний ключ XML_ID.'))
    return hints
  }

  if (fieldId === 'PARENT_ID') {
    hints.push(localizeRu('Используйте поле для импорта подзадач с привязкой к родительской задаче.'))
    hints.push(localizeRu('Поддерживаются Bitrix ID задачи и внешний ключ XML_ID.'))
    return hints
  }

  if (fieldId === 'COMPANY_ID') {
    hints.push(localizeRu('Укажите Bitrix24 ID компании, чтобы привязать запись к существующей компании.'))
    hints.push(localizeRu('Если у вас есть только название компании, используйте тип импорта «Компания + Контакт».'))
    return hints
  }

  if (
    ['enumeration', 'list', 'crm_status', 'crm_category'].includes(normalizedType)
    || (Array.isArray(field?.items) && field.items.length > 0)
  ) {
    hints.push(localizeRu('Выберите соответствие значений в блоке маппинга списков ниже.'))
  }

  if (field?.multiple) {
    hints.push(localizeRu('Несколько значений можно передавать через ";" или с новой строки.'))
  }

  if (normalizedType === 'date' || normalizedType === 'datetime') {
    hints.push(localizeRu('Поддерживаются форматы: YYYY-MM-DD, DD.MM.YYYY, DD/MM/YYYY, MM/DD/YYYY.'))
  }

  if (['integer', 'int', 'double', 'float', 'money', 'number'].includes(normalizedType)) {
    hints.push(localizeRu('Для чисел поддерживаются значения с точкой или запятой.'))
  }

  if (['boolean', 'bool'].includes(normalizedType)) {
    hints.push(localizeRu('Допустимые значения: 1, 0, true, false, yes, no, да, нет.'))
  }

  if (['file', 'disk_file'].includes(normalizedType)) {
    hints.push(localizeRu('Вставьте ссылку на файл (http/https).'))
    hints.push(localizeRu('Поддерживаются: прямая ссылка, ссылка «Поделиться» из Яндекс Диска, Google Drive, Dropbox, OneDrive.'))
  }

  return hints
}

export function getImportEntityLabel(entityType, entityConfig = null) {
  const normalizedEntityType = String(entityType || '').trim()
  if (normalizedEntityType === 'smart_process') {
    const smartProcessTitle = String(entityConfig?.title || '').trim()
    if (smartProcessTitle) {
      const prefix = translateImporterUi('importer.entities.smart_process_single', null, 'Смарт-процесс')
      return `${prefix}: ${smartProcessTitle}`
    }
  }
  if (!normalizedEntityType) {
    return '—'
  }
  // Переводим название типа через i18n по текущей локали UI (RU/EN/BR/…),
  // с русским хардкодом как запасным значением. Иначе история всегда по-русски.
  const fallback = IMPORT_ENTITY_LABELS.get(normalizedEntityType) || normalizedEntityType
  return translateImporterUi(`importer.entities.${normalizedEntityType}`, null, fallback)
}

function localizeScenarioGuide(guide) {
  if (!guide) {
    return guide
  }
  return {
    ...guide,
    title: localizeRu(guide.title),
    description: localizeRu(guide.description),
    highlights: Array.isArray(guide.highlights) ? guide.highlights.map((value) => localizeRu(value)) : guide.highlights,
  }
}

export function buildEntityScenarioGuide(entityType) {
  const normalizedEntityType = String(entityType || '').trim()
  const taskScenario = TASK_IMPORT_SCENARIOS[normalizedEntityType]
  if (taskScenario) {
    return localizeScenarioGuide(taskScenario.guide)
  }

  const crmScenario = CRM_IMPORT_SCENARIOS[normalizedEntityType]
  if (crmScenario) {
    return localizeScenarioGuide(crmScenario.guide)
  }

  const crmGuide = CRM_IMPORT_SCENARIO_GUIDES[normalizedEntityType]
  if (crmGuide) {
    return localizeScenarioGuide(crmGuide)
  }

  const linkedScenario = LINKED_IMPORT_SCENARIOS[normalizedEntityType]
  if (linkedScenario) {
    return localizeScenarioGuide(linkedScenario.guide)
  }

  return {
    title: importerUiLocale === 'ru'
      ? `Импорт в раздел «${getImportEntityLabel(normalizedEntityType)}»`
      : (importerUiLocale === 'br'
        ? `Importação para a seção "${getImportEntityLabel(normalizedEntityType)}"`
        : `Import into the "${getImportEntityLabel(normalizedEntityType)}" section`),
    description: localizeRu('Выберите файл, проверьте структуру, сопоставьте обязательные поля и запустите импорт.'),
    highlights: [
      localizeRu('На шаге соответствия полей обязательно сопоставьте поля с пометкой «Обязательное».'),
      localizeRu('Перед запуском проверьте найденные ошибки и потенциальные дубли.'),
    ],
    exampleColumns: [],
  }
}

export function buildTaskScenarioQuickStart(entityType) {
  void entityType
  return null
}

function buildFieldIndex(fields) {
  return new Map(
    (Array.isArray(fields) ? fields : [])
      .filter((field) => String(field?.id || '').trim().length > 0)
      .map((field) => [String(field?.id || ''), field]),
  )
}

function normalizeValueMapping(valueMapping) {
  if (!valueMapping || typeof valueMapping !== 'object' || Array.isArray(valueMapping)) {
    return {}
  }

  return Object.entries(valueMapping).reduce((normalized, [sourceValue, targetValue]) => {
    const normalizedSourceValue = String(sourceValue || '').trim()
    const normalizedTargetValue = String(targetValue || '').trim()
    if (!normalizedSourceValue || !normalizedTargetValue) {
      return normalized
    }

    normalized[normalizedSourceValue] = normalizedTargetValue
    return normalized
  }, {})
}

function normalizeOptionMatchValue(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04ff]+/g, '')
}

function resolveAutoValueMapping(sourceValue, options) {
  const normalizedSourceValue = normalizeOptionMatchValue(sourceValue)
  if (!normalizedSourceValue) {
    return ''
  }

  for (const option of Array.isArray(options) ? options : []) {
    const optionValue = String(option?.value || '').trim()
    const optionLabel = String(option?.label || '').trim()
    if (!optionValue) {
      continue
    }

    if (
      normalizeOptionMatchValue(optionValue) === normalizedSourceValue
      || normalizeOptionMatchValue(optionLabel) === normalizedSourceValue
    ) {
      return optionValue
    }
  }

  return ''
}

function collectUniqueValues(values) {
  const observedValues = []
  const seenValues = new Set()

  for (const value of Array.isArray(values) ? values : []) {
    const normalizedValue = String(value || '').trim()
    if (!normalizedValue || seenValues.has(normalizedValue)) {
      continue
    }

    seenValues.add(normalizedValue)
    observedValues.push(normalizedValue)
  }

  return observedValues
}

function columnLetterToIndex(column) {
  return String(column || '')
    .trim()
    .toUpperCase()
    .split('')
    .reduce((value, letter) => (value * 26) + (letter.charCodeAt(0) - 64), 0) - 1
}

export function resolveMappingSelectValue(value) {
  return String(value || '') || EMPTY_MAPPING_SELECT_VALUE
}

export function normalizeMappingSelectValue(value) {
  return String(value || '') === EMPTY_MAPPING_SELECT_VALUE ? '' : String(value || '')
}

function buildSelectionIndex(mapping) {
  const index = new Map()

  for (const item of Object.values(mapping || {})) {
    if (!item || typeof item !== 'object') {
      continue
    }

    const column = String(item.column || '')
    const sourceHeader = String(item.source_header || '')
    const targetFieldId = String(item.target_field || '')

    index.set(`${column}:${sourceHeader}`, targetFieldId)
  }

  return index
}

export function buildMappingFieldItems(fields, t = null) {
  return [
    { value: EMPTY_MAPPING_SELECT_VALUE, label: t ? t('importer.mapping.field_placeholder') : 'Не импортировать' },
    ...(Array.isArray(fields) ? fields : []).map((field) => {
      const typeLabel = buildFieldTypeLabel(field?.type, t)
      const titlePrefix = field?.required ? '★ ' : ''
      const title = String(field?.title || field?.id || '')
      return {
        value: String(field?.id || ''),
        label: `${titlePrefix}${title} (${typeLabel})`,
        description: String(field?.id || ''),
      }
    }).filter((field) => field.value.trim().length > 0),
  ]
}

function normalizeCandidateSuggestions(items, fieldMap, t = null) {
  const seenSuggestions = new Set()

  return (Array.isArray(items) ? items : []).reduce((normalized, item) => {
    const targetFieldId = String(item?.target_field || '').trim()
    if (!targetFieldId || seenSuggestions.has(targetFieldId)) {
      return normalized
    }

    seenSuggestions.add(targetFieldId)
    const matchType = String(item?.match_type || '').trim().toLowerCase()
    const matchReason = String(item?.match_reason || '').trim().toLowerCase()
    normalized.push({
      targetFieldId,
      targetFieldTitle: String(item?.target_field_title || fieldMap.get(targetFieldId) || targetFieldId),
      matchType,
      matchLabel: buildAutoMatchLabel(matchType, t),
      matchReason,
      matchReasonLabel: buildAutoMatchReasonLabel(matchReason, t),
    })
    return normalized
  }, [])
}

export function buildMappingRows({
  headers,
  columns,
  fields,
  candidateMapping,
  candidateSuggestions,
  savedMapping,
  preferSavedMapping = true,
  t = null,
}) {
  const safeHeaders = Array.isArray(headers) ? headers : []
  const safeColumns = Array.isArray(columns) ? columns : []
  const fieldMap = buildFieldMap(fields)
  const fieldIndex = buildFieldIndex(fields)
  const hasSavedMapping = Boolean(preferSavedMapping && savedMapping && Object.keys(savedMapping).length > 0)
  const sourceMapping = hasSavedMapping ? savedMapping : candidateMapping
  const selectionIndex = buildSelectionIndex(hasSavedMapping ? savedMapping : candidateMapping)

  return safeHeaders.map((header, index) => {
    const column = String(safeColumns[index] || '')
    const sourceHeader = String(header || '')
    const targetFieldId = String(selectionIndex.get(`${column}:${sourceHeader}`) || '')
    const mappingItem = targetFieldId ? sourceMapping?.[targetFieldId] : null
    const field = targetFieldId ? fieldIndex.get(targetFieldId) : null
    const valueMapping = normalizeValueMapping(mappingItem?.value_mapping)
    const autoMatchType = hasSavedMapping ? '' : String(mappingItem?.match_type || '').trim().toLowerCase()
    const autoMatchReason = hasSavedMapping ? '' : String(mappingItem?.match_reason || '').trim().toLowerCase()
    const columnType = String(mappingItem?.column_type || '').trim().toLowerCase()
    const normalizedCandidateSuggestions = normalizeCandidateSuggestions(
      candidateSuggestions?.[`${column}:${sourceHeader}`],
      fieldMap,
      t,
    )

    const row = {
      key: `${column}:${sourceHeader}`,
      column,
      sourceHeader,
      targetFieldId,
      targetFieldTitle: targetFieldId ? String(fieldMap.get(targetFieldId) || '') : '',
      targetFieldType: field ? normalizeFieldType(field.type) : '',
      targetFieldTypeLabel: field ? buildFieldTypeLabel(field.type, t) : '',
      targetFieldRequired: Boolean(field?.required),
      targetFieldIsCustom: Boolean(field?.is_custom),
      targetFieldIsMultiple: Boolean(field?.multiple),
      targetFieldGuidanceHints: field ? buildFieldGuidanceHints(field) : [],
    }

    if (columnType) {
      row.columnType = columnType
    }

    if (autoMatchType) {
      row.autoMatchType = autoMatchType
      row.autoMatchLabel = buildAutoMatchLabel(autoMatchType, t)
    }

    if (autoMatchReason) {
      row.autoMatchReason = autoMatchReason
      row.autoMatchReasonLabel = buildAutoMatchReasonLabel(autoMatchReason, t)
    }

    if (normalizedCandidateSuggestions.length > 0) {
      row.candidateSuggestions = normalizedCandidateSuggestions
    }

    if (Object.keys(valueMapping).length > 0) {
      row.valueMapping = valueMapping
    }

    return row
  })
}

export function buildRequiredFieldSummary({ fields, mappingRows, defaultFieldIds, ignoreFieldIds } = {}) {
  const ignoredFieldIds = new Set(
    (Array.isArray(ignoreFieldIds) ? ignoreFieldIds : [])
      .map((fieldId) => String(fieldId || '').trim())
      .filter(Boolean),
  )
  const requiredFields = (Array.isArray(fields) ? fields : [])
    .filter((field) => Boolean(field?.required) && !ignoredFieldIds.has(String(field?.id || '').trim()))
    .map((field) => ({
      id: String(field?.id || '').trim(),
      title: String(field?.title || field?.id || '').trim() || localizeRu('Поле'),
    }))
    .filter((field) => field.id.length > 0)

  const mappedFieldIds = new Set(
    (Array.isArray(mappingRows) ? mappingRows : [])
      .map((row) => String(row?.targetFieldId || '').trim())
      .filter(Boolean),
  )
  for (const fieldId of Array.isArray(defaultFieldIds) ? defaultFieldIds : []) {
    const normalizedFieldId = String(fieldId || '').trim()
    if (normalizedFieldId) {
      mappedFieldIds.add(normalizedFieldId)
    }
  }

  const missingRequired = requiredFields.filter((field) => !mappedFieldIds.has(field.id))

  return {
    totalRequired: requiredFields.length,
    mappedRequired: requiredFields.length - missingRequired.length,
    missingRequiredCount: missingRequired.length,
    hasRequiredFields: requiredFields.length > 0,
    hasMissingRequired: missingRequired.length > 0,
    requiredFields,
    missingRequired,
  }
}

export function buildMappingPayload(rows) {
  return (Array.isArray(rows) ? rows : []).reduce((payload, row) => {
    const targetFieldId = normalizeMappingSelectValue(row?.targetFieldId)
    if (!targetFieldId) {
      return payload
    }

    const mappingItem = {
      source_header: String(row?.sourceHeader || ''),
      column: String(row?.column || ''),
      target_field: targetFieldId,
    }
    const columnType = String(row?.columnType || '').trim().toLowerCase()
    if (columnType) {
      mappingItem.column_type = columnType
    }
    const valueMapping = normalizeValueMapping(row?.valueMapping)
    if (Object.keys(valueMapping).length > 0) {
      mappingItem.value_mapping = valueMapping
    }

    payload[targetFieldId] = mappingItem

    return payload
  }, {})
}

export function buildValueMappingRows({
  previewRows,
  headerRow,
  dataStartRow,
  observedValues,
  mappingRows,
  fields,
  savedMapping,
}) {
  const safePreviewRows = Array.isArray(previewRows) ? previewRows : []
  const safeObservedValues = observedValues && typeof observedValues === 'object' ? observedValues : {}
  const safeMappingRows = Array.isArray(mappingRows) ? mappingRows : []
  const fieldIndex = buildFieldIndex(fields)
  const safeSavedMapping = savedMapping && typeof savedMapping === 'object' ? savedMapping : {}
  const previewStartIndex = Math.max(0, Number(dataStartRow || headerRow || 1) - 1)

  return safeMappingRows.flatMap((mappingRow) => {
    const targetFieldId = String(mappingRow?.targetFieldId || '').trim()
    const field = fieldIndex.get(targetFieldId)
    const fieldItems = Array.isArray(field?.items) ? field.items : []
    if (!targetFieldId || fieldItems.length === 0) {
      return []
    }

    const sourceColumnIndex = columnLetterToIndex(mappingRow?.column)
    if (sourceColumnIndex < 0) {
      return []
    }

    const observedSourceValues = collectUniqueValues(
      safeObservedValues[targetFieldId] || safePreviewRows.slice(previewStartIndex).map((row) => row?.[sourceColumnIndex]),
    )

    if (!observedSourceValues.length) {
      return []
    }

    const valueMapping = {
      ...normalizeValueMapping(safeSavedMapping?.[targetFieldId]?.value_mapping),
      ...normalizeValueMapping(mappingRow?.valueMapping),
    }
    const options = fieldItems
      .map((item) => ({
        value: String(item?.id || '').trim(),
        label: String(item?.title || item?.id || '').trim(),
      }))
      .filter((item) => item.value.length > 0)

    return observedSourceValues.map((sourceValue) => ({
      key: `${targetFieldId}:${sourceValue}`,
      targetFieldId,
      targetFieldTitle: String(field?.title || targetFieldId),
      sourceValue,
      selectedTargetValue: String(valueMapping[sourceValue] || resolveAutoValueMapping(sourceValue, options) || ''),
      options,
    }))
  })
}

export function buildValueMappingStatus(rows) {
  const safeRows = Array.isArray(rows) ? rows : []
  const unmappedValues = safeRows.filter((row) => String(row?.selectedTargetValue || '').trim().length === 0).length

  return {
    totalValues: safeRows.length,
    mappedValues: safeRows.length - unmappedValues,
    unmappedValues,
    hasUnmappedValues: unmappedValues > 0,
  }
}

export function buildUnmappedValueSummary({ unmappedValues, fields } = {}) {
  const fieldMap = buildFieldMap(fields)
  const groups = Object.entries(unmappedValues && typeof unmappedValues === 'object' ? unmappedValues : {})
    .map(([fieldId, values]) => {
      const normalizedValues = collectUniqueValues(values)
      if (!normalizedValues.length) {
        return null
      }

      return {
        fieldId: String(fieldId || ''),
        fieldTitle: String(fieldMap.get(String(fieldId || '')) || fieldId || 'Поле'),
        values: normalizedValues,
        count: normalizedValues.length,
      }
    })
    .filter(Boolean)

  return {
    totalValues: groups.reduce((total, group) => total + Number(group?.count || 0), 0),
    fieldCount: groups.length,
    hasUnmappedValues: groups.length > 0,
    groups,
  }
}

export function buildDedupPayload(settings) {
  const linkedEntityIds = Object.keys(LINKED_ENTITY_FIELD_PREFIXES)
  const hasLinkedEntitySettings = (
    settings
    && typeof settings === 'object'
    && linkedEntityIds.some((entityId) => settings[entityId] && typeof settings[entityId] === 'object')
  )

  if (hasLinkedEntitySettings) {
    return linkedEntityIds.reduce((payload, entityId) => {
      if (!settings?.[entityId] || typeof settings[entityId] !== 'object') {
        return payload
      }

      payload[entityId] = buildDedupPayload(settings[entityId])
      return payload
    }, {})
  }

  const strategy = SUPPORTED_DEDUP_STRATEGIES.includes(String(settings?.strategy || ''))
    ? String(settings?.strategy || '')
    : 'create'

  const fields = Array.from(new Set(
    (Array.isArray(settings?.fields) ? settings.fields : [])
      .map((field) => String(field || '').trim())
      .filter((field) => field && _DEDUP_FIELD_RE.test(field)),
  ))

  const condition = String(settings?.condition || 'any') === 'all' ? 'all' : 'any'

  return {
    strategy,
    fields: strategy === 'create' ? [] : fields,
    condition,
  }
}

const IMPORTER_FIELD_LABELS = {
  // Universal / CRM
  ID: 'Bitrix24 ID',
  TITLE: 'Название / заголовок',
  NAME: 'Имя',
  LAST_NAME: 'Фамилия',
  SECOND_NAME: 'Отчество',
  EMAIL: 'Email',
  PHONE: 'Телефон',
  WEB: 'Сайт',
  IM: 'Мессенджер',
  DESCRIPTION: 'Описание',
  OPPORTUNITY: 'Сумма',
  CURRENCY_ID: 'Валюта',
  STAGE_ID: 'Стадия',
  STATUS_ID: 'Статус',
  STATUS: 'Статус',
  SOURCE_ID: 'Источник',
  TYPE_ID: 'Тип',
  CATEGORY_ID: 'Направление',
  ASSIGNED_BY_ID: 'Ответственный',
  RESPONSIBLE_ID: 'Ответственный',
  CREATED_BY: 'Постановщик',
  DATE_CREATE: 'Дата создания',
  DATE_MODIFY: 'Дата изменения',
  CREATED_TIME: 'Дата создания',
  UPDATED_TIME: 'Дата изменения',
  GROUP_ID: 'Рабочая группа',
  COMPANY_ID: 'Компания',
  CONTACT_ID: 'Контакт',
  COMMENTS: 'Комментарий',
  XML_ID: 'Внешний ID',
  // Tasks
  PRIORITY: 'Приоритет',
  DEADLINE: 'Крайний срок',
  TAGS: 'Теги',
  ACCOMPLICES: 'Соисполнители',
  AUDITORS: 'Наблюдатели',
  PARENT_ID: 'ID родительской задачи',
  START_DATE_PLAN: 'Плановая дата начала',
  END_DATE_PLAN: 'Плановая дата завершения',
  // Task comment
  TASK_ID: 'ID задачи',
  AUTHOR_ID: 'Автор',
  POST_MESSAGE: 'Комментарий',
  // Task checklist
  IS_COMPLETE: 'Выполнено',
  // Task attachment / CRM files
  FILE_URL: 'Ссылка на файл',
  FILE_NAME: 'Имя файла',
  FIELD_ID: 'Поле Bitrix24 (ID)',
  // CRM Activity
  OWNER_TYPE_ID: 'Тип сущности CRM',
  OWNER_ID: 'ID записи CRM',
  SUBJECT: 'Тема',
  START_TIME: 'Дата начала',
  END_TIME: 'Дата окончания',
  DIRECTION: 'Направление',
  COMMUNICATIONS_VALUE: 'Телефон / Email',
  // CRM Note
  ENTITY_TYPE: 'Тип сущности CRM',
  ENTITY_ID: 'ID записи CRM',
  COMMENT: 'Текст заметки',
  // Users
  PERSONAL_PHONE: 'Личный телефон',
  PERSONAL_MOBILE: 'Мобильный телефон',
  WORK_PHONE: 'Рабочий телефон',
  WORK_POSITION: 'Должность',
  UF_DEPARTMENT: 'Отдел',
  ACTIVE: 'Активен',
  // Departments
  PARENT: 'Родительский отдел (ID)',
  UF_HEAD: 'Руководитель (ID)',
  SORT: 'Сортировка',
}

const IMPORTER_FIELD_TITLE_LABELS = {
  DATECREATE: 'Дата создания',
  CREATEDTIME: 'Дата создания',
  DATEMODIFY: 'Дата изменения',
  UPDATEDTIME: 'Дата изменения',
}

function containsCyrillic(value) {
  return /[А-Яа-яЁё]/.test(String(value || ''))
}

function normalizeImporterFieldTitleKey(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
}

export function formatImporterFieldLabel(fieldId, fieldTitle = '', t = null) {
  t = t || importerUiTranslator
  const normalizedFieldId = String(fieldId || '').trim().toUpperCase()
  if (!normalizedFieldId) {
    return ''
  }

  for (const [prefix, i18nKey] of Object.entries(LINKED_FIELD_PREFIX_I18N)) {
    if (normalizedFieldId.startsWith(prefix) && normalizedFieldId.length > prefix.length) {
      const entityLabel = t ? t(i18nKey) : LINKED_FIELD_PREFIX_LABELS[prefix]
      return `${entityLabel}: ${formatImporterFieldLabel(normalizedFieldId.slice(prefix.length), fieldTitle, t)}`
    }
  }

  if (t) {
    const i18nKey = `importer.field_labels.${normalizedFieldId}`
    const translated = t(i18nKey, '')
    if (translated && translated !== i18nKey) {
      return translated
    }
  }

  if (Object.hasOwn(IMPORTER_FIELD_LABELS, normalizedFieldId)) {
    return IMPORTER_FIELD_LABELS[normalizedFieldId]
  }

  const normalizedFieldTitle = String(fieldTitle || '').trim()

  if (t) {
    if (normalizedFieldTitle) {
      return normalizedFieldTitle
    }
  } else {
    if (normalizedFieldTitle && containsCyrillic(normalizedFieldTitle)) {
      return normalizedFieldTitle
    }
  }

  const normalizedFieldTitleKey = normalizeImporterFieldTitleKey(normalizedFieldTitle)
  if (normalizedFieldTitleKey && Object.hasOwn(IMPORTER_FIELD_TITLE_LABELS, normalizedFieldTitleKey)) {
    return IMPORTER_FIELD_TITLE_LABELS[normalizedFieldTitleKey]
  }

  return normalizedFieldTitle || normalizedFieldId
}

export function buildDedupFieldOptions(mappingRows, fields, t = null) {
  const fieldPattern = /^[A-Z][A-Z0-9_]*$/
  const fieldIndex = new Map(
    (Array.isArray(fields) ? fields : [])
      .filter((field) => field && typeof field === 'object')
      .map((field) => [String(field.id || '').trim().toUpperCase(), field]),
  )
  const selectedFields = new Set(
    (Array.isArray(mappingRows) ? mappingRows : [])
      .map((row) => normalizeMappingSelectValue(row?.targetFieldId))
      .map((fieldId) => String(fieldId || '').trim().toUpperCase())
      .filter((fieldId) => fieldId && fieldPattern.test(fieldId)),
  )

  return Array.from(selectedFields)
    .filter((fieldId) => !fieldId.startsWith('UF_') && !fieldIndex.get(fieldId)?.is_custom)
    .map((fieldId) => {
      const field = fieldIndex.get(fieldId)
      const idHint = t ? t('importer.dedup.id_search_hint', 'Прямой поиск по ID записи Bitrix24') : 'Прямой поиск по ID записи Bitrix24'
      // 'ID' — обычный тип; 'COMPANY__ID'/'CONTACT__ID'/'DEAL__ID' — ID под-сущности в связанном импорте.
      const updatesById = fieldId === 'ID' || fieldId.endsWith('__ID')
      return {
        id: fieldId,
        label: formatImporterFieldLabel(fieldId, field?.title, t),
        hint: updatesById ? idHint : undefined,
        updatesById,
      }
    })
}

export function buildValidationIssueRows(validationData) {
  return (Array.isArray(validationData?.issues) ? validationData.issues : []).map((issue) => ({
    key: `${Number(issue?.row_number || 0)}:${String(issue?.column || '')}:${String(issue?.target_field || '')}`,
    rowNumber: Number(issue?.row_number || 0),
    column: String(issue?.column || ''),
    sourceHeader: String(issue?.source_header || ''),
    targetField: String(issue?.target_field || ''),
    message: String(issue?.message || ''),
    value: String(issue?.value || '').trim() || '—',
  }))
}

function buildFlatImportRunRows(importRunData, entityType = '') {
  return (Array.isArray(importRunData?.results) ? importRunData.results : []).map((item) => {
    const status = String(item?.status || '')
    const linkedRecords = item?.linked_records && typeof item.linked_records === 'object' ? item.linked_records : null
    const recordId = buildImportRunRecordId(item, linkedRecords)
    const duplicateMatchDetails = buildDuplicateMatchDetails(item)
    const dedupMissingDetails = buildDedupMissingDetails(item)
    const errorDetails = String(item?.error || '').trim()
    const linkedDetails = buildLinkedImportRunDetails(linkedRecords)

    return {
      key: `${Number(item?.row_number || 0)}:${status}`,
      rowNumber: Number(item?.row_number || 0),
      status,
      statusLabel: getImportRunStatusLabel(status),
      createdAt: buildImportRunCreatedAt(item),
      entityLabel: buildImportRunEntityLabel(item, linkedRecords, entityType),
      title: buildImportRunTitle(item, linkedRecords),
      recordId,
      details: [
        errorDetails || linkedDetails,
        duplicateMatchDetails,
        dedupMissingDetails,
      ].filter(Boolean).join(' · ') || '—',
    }
  })
}

function getLinkedScenarioEntityGroups(entityType = '', fallbackEntityIds = []) {
  const normalizedEntityType = String(entityType || '').trim()
  const scenario = LINKED_IMPORT_SCENARIOS[normalizedEntityType]
  if (scenario && Array.isArray(scenario.linkedEntities) && scenario.linkedEntities.length > 0) {
    return scenario.linkedEntities.map((entity) => ({
      id: String(entity?.id || '').trim().toLowerCase(),
      label: String(entity?.label || getLinkedEntityDisplayMeta(entity?.id).singular || '').trim(),
      prefix: String(entity?.prefix || LINKED_ENTITY_FIELD_PREFIXES[String(entity?.id || '').trim().toLowerCase()] || '').trim(),
    })).filter((entity) => entity.id)
  }

  return (Array.isArray(fallbackEntityIds) ? fallbackEntityIds : [])
    .map((entityId) => String(entityId || '').trim().toLowerCase())
    .filter(Boolean)
    .map((entityId) => ({
      id: entityId,
      label: getLinkedEntityDisplayMeta(entityId).singular,
      prefix: String(LINKED_ENTITY_FIELD_PREFIXES[entityId] || '').trim(),
    }))
}

function extractLinkedFieldDisplayValue(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          return String(item.VALUE || item.value || '').trim()
        }
        return String(item || '').trim()
      })
      .filter(Boolean)
      .join(', ')
  }

  return String(value || '').trim()
}

function buildLinkedEntityTitleFromFields(entityId, fields) {
  const safeFields = fields && typeof fields === 'object' ? fields : {}
  if (entityId === 'company' || entityId === 'deal') {
    return extractLinkedFieldDisplayValue(safeFields.TITLE) || getLinkedEntityDisplayMeta(entityId).emptyTitle
  }

  if (entityId === 'contact') {
    const nameParts = [
      extractLinkedFieldDisplayValue(safeFields.NAME),
      extractLinkedFieldDisplayValue(safeFields.LAST_NAME),
    ].filter(Boolean)
    if (nameParts.length > 0) {
      return nameParts.join(' ')
    }

    const fallback = extractLinkedFieldDisplayValue(safeFields.EMAIL) || extractLinkedFieldDisplayValue(safeFields.PHONE)
    return fallback || getLinkedEntityDisplayMeta(entityId).emptyTitle
  }

  return getLinkedEntityDisplayMeta(entityId).emptyTitle
}

function buildLinkedEntityExtraDetails(entityId, fields, prefix = '') {
  const safeFields = fields && typeof fields === 'object' ? fields : {}
  const hiddenFieldIds = new Set(
    entityId === 'contact'
      ? ['NAME', 'LAST_NAME']
      : ['TITLE'],
  )

  return Object.entries(safeFields)
    .map(([fieldId, value]) => [String(fieldId || '').trim(), extractLinkedFieldDisplayValue(value)])
    .filter(([fieldId, value]) => fieldId && value && !hiddenFieldIds.has(fieldId))
    .map(([fieldId, value]) => `${prefix}${fieldId}: ${value}`)
    .join(' · ')
}

function buildLinkedMatchDetails(entityId, entityMeta, prefix = '', t = null) {
  const duplicateMatchFields = Array.isArray(entityMeta?.duplicate_match_fields) ? entityMeta.duplicate_match_fields : []
  const dedupMissingFields = Array.isArray(entityMeta?.dedup_missing_fields) ? entityMeta.dedup_missing_fields : []
  const matchFields = duplicateMatchFields.map((fieldId) => formatImporterFieldLabel(`${prefix}${String(fieldId || '').trim()}`, '', t)).join(', ')
  const missingFields = dedupMissingFields.map((fieldId) => formatImporterFieldLabel(`${prefix}${String(fieldId || '').trim()}`, '', t)).join(', ')
  const matchDetails = matchFields
    ? (t ? t('importer.dedup_warning.match_label', { fields: matchFields }) : `Совпадение: ${matchFields}`)
    : ''
  const missingDetails = missingFields
    ? (t ? t('importer.dedup_warning.fields_label', { fields: missingFields }) : `Неполный поиск дублей: ${missingFields}`)
    : ''

  return [matchDetails, missingDetails].filter(Boolean).join(' · ')
}

function splitLinkedFieldsByEntity(fields, entityGroups) {
  const safeFields = fields && typeof fields === 'object' ? fields : {}
  return entityGroups.reduce((result, group) => {
    const normalizedPrefix = String(group?.prefix || '').trim().toUpperCase()
    result[group.id] = Object.entries(safeFields).reduce((entityFields, [fieldId, value]) => {
      const normalizedFieldId = String(fieldId || '').trim()
      if (!normalizedPrefix || !normalizedFieldId.toUpperCase().startsWith(normalizedPrefix)) {
        return entityFields
      }
      entityFields[normalizedFieldId.slice(normalizedPrefix.length)] = value
      return entityFields
    }, {})
    return result
  }, {})
}

function resolveLinkedPrimaryGroupKey(entityId, entityFields, linkedRecord = null) {
  const normalizedEntityId = String(entityId || '').trim().toLowerCase()
  const normalizedLinkedRecord = normalizeLinkedRecord(linkedRecord)
  if (normalizedLinkedRecord?.id) {
    return `${normalizedEntityId}:${normalizedLinkedRecord.id}`
  }

  const safeFields = entityFields && typeof entityFields === 'object' ? entityFields : {}
  const externalKey = extractLinkedFieldDisplayValue(safeFields.EXTERNAL_KEY)
  if (externalKey) {
    return `${normalizedEntityId}:${externalKey}`
  }

  const explicitId = extractLinkedFieldDisplayValue(safeFields.ID)
  if (explicitId) {
    return `${normalizedEntityId}:${explicitId}`
  }

  const title = buildLinkedEntityTitleFromFields(normalizedEntityId, safeFields)
  if (title && title !== getLinkedEntityDisplayMeta(normalizedEntityId).emptyTitle) {
    return `${normalizedEntityId}:${title}`
  }

  return ''
}

function buildLinkedDryRunEntityStatus(itemStatus, entityMeta) {
  const normalizedStatus = String(itemStatus || '').trim()
  const hasDuplicateMatch = Array.isArray(entityMeta?.duplicate_match_fields) && entityMeta.duplicate_match_fields.length > 0

  if (normalizedStatus === 'pending_decision') {
    return hasDuplicateMatch ? 'pending_decision' : 'ready'
  }
  if (normalizedStatus === 'ready_update') {
    return hasDuplicateMatch ? 'ready_update' : 'ready'
  }
  if (normalizedStatus === 'skipped_duplicate') {
    return hasDuplicateMatch ? 'skipped_duplicate' : 'skipped'
  }

  return normalizedStatus || 'ready'
}

function getDryRunStatusLabel(status) {
  const normalizedStatus = String(status || '').trim()
  const fallback = {
    ready: 'Готово',
    ready_update: 'Готово к обновлению',
    skipped: 'Пропущено',
    skipped_duplicate: 'Дубль пропущен',
    pending_decision: 'Ожидает решения',
    cancelled: 'Остановлено',
  }[normalizedStatus]
  if (!fallback) {
    return normalizedStatus || '—'
  }
  return translateImporterUi(`importer.run_status.dry_${normalizedStatus}`, null, fallback)
}

function getLinkedImportEntityStatusLabel(status) {
  const normalizedStatus = String(status || '').trim()
  const fallback = {
    created: 'Создано',
    updated: 'Обновлено',
    existing: 'Найдено',
    skipped: 'Пропущено',
    failed: 'Ошибка',
    cancelled: 'Остановлено',
  }[normalizedStatus]
  if (!fallback) {
    return normalizedStatus || '—'
  }
  return translateImporterUi(`importer.run_status.import_${normalizedStatus}`, null, fallback)
}

function resolveGroupedPrimaryStatus(currentStatus, nextStatus) {
  const normalizedCurrent = String(currentStatus || '').trim()
  const normalizedNext = String(nextStatus || '').trim()
  const priority = ['failed', 'skipped', 'cancelled', 'updated', 'created', 'ready_update', 'ready', 'pending_decision', 'existing']
  const currentPriority = priority.indexOf(normalizedCurrent)
  const nextPriority = priority.indexOf(normalizedNext)
  if (nextPriority === -1) {
    return normalizedCurrent || normalizedNext
  }
  if (currentPriority === -1) {
    return normalizedNext
  }
  return nextPriority < currentPriority ? normalizedNext : normalizedCurrent
}

function buildGroupedLinkedDryRunRows(dryRunData, entityType) {
  const results = Array.isArray(dryRunData?.results) ? dryRunData.results : []
  const entityGroups = getLinkedScenarioEntityGroups(entityType, Object.keys(LINKED_ENTITY_FIELD_PREFIXES))
  const primaryEntity = entityGroups[0]
  if (!primaryEntity) {
    return []
  }

  const groups = []
  const groupsByKey = new Map()
  const fallbackRows = []

  results.forEach((item, index) => {
    const entityFieldsById = splitLinkedFieldsByEntity(item?.fields, entityGroups)
    const primaryFields = entityFieldsById[primaryEntity.id]
    if (!primaryFields || Object.keys(primaryFields).length === 0) {
      const flatRow = buildFlatDryRunRows({ results: [item] })[0]
      if (flatRow) {
        fallbackRows.push(flatRow)
      }
      return
    }

    const groupKey = resolveLinkedPrimaryGroupKey(primaryEntity.id, primaryFields) || `${primaryEntity.id}:row:${Number(item?.row_number || index + 1)}`
    const primaryMeta = item?.linked?.[primaryEntity.id] && typeof item.linked[primaryEntity.id] === 'object' ? item.linked[primaryEntity.id] : {}
    const primaryStatus = buildLinkedDryRunEntityStatus(item?.status, primaryMeta)
    const primaryDetails = ''

    let groupedRow = groupsByKey.get(groupKey)
    if (!groupedRow) {
      groupedRow = {
        key: groupKey,
        rowNumber: Number(item?.row_number || 0),
        rowNumberLabel: String(item?.row_number || '—'),
        status: primaryStatus,
        statusLabel: getDryRunStatusLabel(primaryStatus),
        details: '—',
        entityTree: {
          primary: {
            key: `${groupKey}:primary`,
            entityId: primaryEntity.id,
            entityLabel: primaryEntity.label,
            title: buildLinkedEntityTitleFromFields(primaryEntity.id, primaryFields),
            recordId: '—',
            status: primaryStatus,
            statusLabel: getDryRunStatusLabel(primaryStatus),
            rowNumbers: [Number(item?.row_number || 0)].filter((rowNumber) => rowNumber > 0),
            details: primaryDetails,
          },
          linkedItems: [],
        },
      }
      groupsByKey.set(groupKey, groupedRow)
      groups.push(groupedRow)
    } else {
      const nextRowNumber = Number(item?.row_number || 0)
      if (nextRowNumber > 0 && !groupedRow.entityTree.primary.rowNumbers.includes(nextRowNumber)) {
        groupedRow.entityTree.primary.rowNumbers.push(nextRowNumber)
      }
      groupedRow.rowNumber = Math.min(groupedRow.rowNumber, Number(item?.row_number || groupedRow.rowNumber || 0))
      groupedRow.status = resolveGroupedPrimaryStatus(groupedRow.status, primaryStatus)
      groupedRow.statusLabel = getDryRunStatusLabel(groupedRow.status)
      groupedRow.entityTree.primary.status = groupedRow.status
      groupedRow.entityTree.primary.statusLabel = groupedRow.statusLabel
      groupedRow.entityTree.primary.details = groupedRow.entityTree.primary.details || primaryDetails
    }

    entityGroups.slice(1).forEach((group) => {
      const entityFields = entityFieldsById[group.id]
      if (!entityFields || Object.keys(entityFields).length === 0) {
        return
      }

      const entityMeta = item?.linked?.[group.id] && typeof item.linked[group.id] === 'object' ? item.linked[group.id] : {}
      const entityStatus = buildLinkedDryRunEntityStatus(item?.status, entityMeta)
      const entityTitle = buildLinkedEntityTitleFromFields(group.id, entityFields)
      const entityRecordId = '—'
      const entityIdentity = extractLinkedFieldDisplayValue(entityFields.EXTERNAL_KEY)
        || extractLinkedFieldDisplayValue(entityFields.ID)
        || extractLinkedFieldDisplayValue(entityFields.EMAIL)
        || extractLinkedFieldDisplayValue(entityFields.PHONE)
        || entityTitle
      const itemKey = `${groupKey}:${group.id}:${entityIdentity || index}:${groupedRow.entityTree.linkedItems.length}`
      groupedRow.entityTree.linkedItems.push({
        key: itemKey,
        entityId: group.id,
        entityLabel: group.label,
        title: entityTitle,
        recordId: entityRecordId,
        status: entityStatus,
        statusLabel: getDryRunStatusLabel(entityStatus),
        rowNumbers: [Number(item?.row_number || 0)].filter((rowNumber) => rowNumber > 0),
        details: '',
      })
    })
  })

  groups.forEach((group) => {
    group.entityTree.primary.rowNumbers.sort((left, right) => left - right)
    group.rowNumberLabel = group.entityTree.primary.rowNumbers.join(', ') || String(group.rowNumber || '—')
  })

  return [...groups, ...fallbackRows].sort((left, right) => Number(left?.rowNumber || 0) - Number(right?.rowNumber || 0))
}

function buildGroupedLinkedImportRunRows(importRunData, entityType) {
  const results = Array.isArray(importRunData?.results) ? importRunData.results : []
  const discoveredEntityIds = Array.from(new Set(
    results.flatMap((item) => getLinkedRecordSectionIds(item?.linked_records)),
  ))
  const entityGroups = getLinkedScenarioEntityGroups(entityType, discoveredEntityIds)
  const primaryEntity = entityGroups[0]
  if (!primaryEntity) {
    return []
  }

  const groups = []
  const groupsByKey = new Map()
  const fallbackRows = []

  results.forEach((item, index) => {
    const linkedRecords = item?.linked_records && typeof item.linked_records === 'object' ? item.linked_records : null
    const primaryRecord = normalizeLinkedRecord(linkedRecords?.[primaryEntity.id])
    if (!primaryRecord) {
      const flatRow = buildFlatImportRunRows({ results: [item] }, entityType)[0]
      if (flatRow) {
        fallbackRows.push(flatRow)
      }
      return
    }

    const groupKey = resolveLinkedPrimaryGroupKey(primaryEntity.id, {}, primaryRecord) || `${primaryEntity.id}:row:${Number(item?.row_number || index + 1)}`
    const primaryStatus = String(primaryRecord.status || item?.status || '').trim() || 'created'
    let groupedRow = groupsByKey.get(groupKey)
    if (!groupedRow) {
      groupedRow = {
        key: groupKey,
        rowNumber: Number(item?.row_number || 0),
        rowNumberLabel: String(item?.row_number || '—'),
        status: primaryStatus,
        statusLabel: getLinkedImportEntityStatusLabel(primaryStatus),
        createdAt: buildImportRunCreatedAt(item),
        entityLabel: primaryEntity.label,
        title: primaryRecord.title || getLinkedEntityDisplayMeta(primaryEntity.id).emptyTitle,
        recordId: primaryRecord.id || '—',
        details: '—',
        hasProblem: IMPORT_RUN_PROBLEM_STATUSES.has(normalizeImportRunStatus(item?.status)),
        hasDedupRisk: Array.isArray(item?.dedup_missing_fields) && item.dedup_missing_fields.length > 0,
        entityTree: {
          primary: {
            key: `${groupKey}:primary`,
            entityId: primaryEntity.id,
            entityLabel: primaryEntity.label,
            title: primaryRecord.title || getLinkedEntityDisplayMeta(primaryEntity.id).emptyTitle,
            recordId: primaryRecord.id || '—',
            status: primaryStatus,
            statusLabel: getLinkedImportEntityStatusLabel(primaryStatus),
            rowNumbers: [Number(item?.row_number || 0)].filter((rowNumber) => rowNumber > 0),
            details: '',
          },
          linkedItems: [],
        },
      }
      groupsByKey.set(groupKey, groupedRow)
      groups.push(groupedRow)
    } else {
      const nextRowNumber = Number(item?.row_number || 0)
      if (nextRowNumber > 0 && !groupedRow.entityTree.primary.rowNumbers.includes(nextRowNumber)) {
        groupedRow.entityTree.primary.rowNumbers.push(nextRowNumber)
      }
      groupedRow.rowNumber = Math.min(groupedRow.rowNumber, Number(item?.row_number || groupedRow.rowNumber || 0))
      groupedRow.status = resolveGroupedPrimaryStatus(groupedRow.status, primaryStatus)
      groupedRow.statusLabel = getLinkedImportEntityStatusLabel(groupedRow.status)
      groupedRow.entityTree.primary.status = groupedRow.status
      groupedRow.entityTree.primary.statusLabel = groupedRow.statusLabel
      groupedRow.hasProblem = groupedRow.hasProblem || IMPORT_RUN_PROBLEM_STATUSES.has(normalizeImportRunStatus(item?.status))
      groupedRow.hasDedupRisk = groupedRow.hasDedupRisk || (Array.isArray(item?.dedup_missing_fields) && item.dedup_missing_fields.length > 0)
    }

    entityGroups.slice(1).forEach((group) => {
      const linkedRecord = normalizeLinkedRecord(linkedRecords?.[group.id])
      if (!linkedRecord) {
        return
      }
      const itemKey = `${groupKey}:${group.id}:${linkedRecord.id || linkedRecord.title || index}:${groupedRow.entityTree.linkedItems.length}`
      groupedRow.entityTree.linkedItems.push({
        key: itemKey,
        entityId: group.id,
        entityLabel: group.label,
        title: linkedRecord.title || getLinkedEntityDisplayMeta(group.id).emptyTitle,
        recordId: linkedRecord.id || '—',
        status: linkedRecord.status || 'created',
        statusLabel: getLinkedImportEntityStatusLabel(linkedRecord.status || 'created'),
        rowNumbers: [Number(item?.row_number || 0)].filter((rowNumber) => rowNumber > 0),
        details: '',
      })
    })
  })

  groups.forEach((group) => {
    group.entityTree.primary.rowNumbers.sort((left, right) => left - right)
    group.rowNumberLabel = group.entityTree.primary.rowNumbers.join(', ') || String(group.rowNumber || '—')
  })

  return [...groups, ...fallbackRows].sort((left, right) => Number(left?.rowNumber || 0) - Number(right?.rowNumber || 0))
}

export function buildImportRunRows(importRunData, entityType = '') {
  if (isLinkedImportEntityType(entityType)) {
    const groupedRows = buildGroupedLinkedImportRunRows(importRunData, entityType)
    if (groupedRows.length > 0) {
      return groupedRows
    }
  }

  return buildFlatImportRunRows(importRunData, entityType)
}

const IMPORT_RUN_STATUS_LABELS = {
  created: 'Создано',
  updated: 'Обновлено',
  failed: 'Ошибка',
  skipped: 'Пропущено',
  skipped_duplicate: 'Дубль пропущен',
  cancelled: 'Остановлено',
}

function getImportRunStatusLabel(status) {
  const normalizedStatus = String(status || '').trim()
  const fallback = IMPORT_RUN_STATUS_LABELS[normalizedStatus]
  if (!fallback) {
    return normalizedStatus || '—'
  }
  const i18nKey = normalizedStatus === 'skipped_duplicate'
    ? 'importer.run_status.dry_skipped_duplicate'
    : `importer.run_status.import_${normalizedStatus}`
  return translateImporterUi(i18nKey, null, fallback)
}

const IMPORT_RUN_PROBLEM_STATUSES = new Set(['failed', 'skipped', 'cancelled'])
const IMPORT_RUN_SKIPPED_STATUSES = new Set(['skipped', 'skipped_duplicate'])
const DEDUP_RISK_DETAILS_PREFIX = 'Неполный поиск дублей:'

function normalizeImportRunStatus(value) {
  return String(value || '').trim()
}

function buildImportRunCreatedAt(item) {
  return String(item?.report_date_time || '').trim() || '—'
}

function getLinkedRecordSectionIds(linkedRecords) {
  if (!linkedRecords || typeof linkedRecords !== 'object') {
    return []
  }

  return Object.keys(linkedRecords)
    .filter((sectionId) => normalizeLinkedRecord(linkedRecords?.[sectionId]))
}

function getLinkedEntityDisplayMeta(sectionId) {
  const normalizedSectionId = String(sectionId || '').trim()
  const meta = LINKED_ENTITY_DISPLAY_META[normalizedSectionId]
  if (!meta) {
    return {
      singular: normalizedSectionId || localizeRu('Связанная запись'),
      plural: normalizedSectionId || localizeRu('Связанные записи'),
      emptyTitle: translateImporterUi('importer.common.untitled', null, 'Без названия'),
    }
  }
  return {
    singular: translateImporterUi(`importer.entities.${normalizedSectionId}_single`, null, meta.singular),
    plural: translateImporterUi(`importer.entities.${normalizedSectionId}`, null, meta.plural),
    emptyTitle: normalizedSectionId === 'contact'
      ? translateImporterUi('importer.session_status.unnamed', null, meta.emptyTitle)
      : translateImporterUi('importer.common.untitled', null, meta.emptyTitle),
  }
}

function buildLinkedEntitySummaryLabel(linkedRecords) {
  const sectionIds = getLinkedRecordSectionIds(linkedRecords)
  if (!sectionIds.length) {
    return '—'
  }

  return sectionIds.map((sectionId) => getLinkedEntityDisplayMeta(sectionId).singular).join(' + ')
}

function buildImportRunEntityLabel(item, linkedRecords, entityType = '') {
  // Translate the entity label from entityType at display time so the import
  // history follows the current UI language instead of the language frozen
  // into report_entity at import time.
  const normalizedType = String(entityType || '').trim()
  const isLinkedType = isLinkedImportEntityType(normalizedType)
  if (normalizedType && !isLinkedType) {
    const translated = translateImporterUi(`importer.entities.${normalizedType}_single`, null, '')
    if (translated) {
      return translated
    }
  }

  if (isLinkedType || getLinkedRecordSectionIds(linkedRecords).length) {
    return buildLinkedEntitySummaryLabel(linkedRecords)
  }

  // Fallback to the value stored by the backend (already localized at import time).
  return String(item?.report_entity || '').trim() || '—'
}

function buildImportRunTitle(item, linkedRecords) {
  const reportTitle = String(item?.report_title || '').trim()
  if (reportTitle) {
    return reportTitle
  }

  const linkedTitles = getLinkedRecordSectionIds(linkedRecords)
    .map((sectionId) => normalizeLinkedRecord(linkedRecords?.[sectionId])?.title)
    .filter(Boolean)
  return linkedTitles.join(' / ') || '—'
}

function normalizeImportRunReason(item) {
  return String(item?.error || '').trim() || localizeRu('Без описания')
}

export function buildImportRunStatusFilters(importRunData, entityType = '') {
  const groupedRows = isLinkedImportEntityType(entityType) ? buildImportRunRows(importRunData, entityType) : []
  const hasGroupedRows = groupedRows.length > 0
  const results = hasGroupedRows ? groupedRows : (Array.isArray(importRunData?.results) ? importRunData.results : [])
  const counts = {
    all: results.length,
    problem: 0,
    dedup_risk: 0,
    created: 0,
    updated: 0,
    failed: 0,
    skipped: 0,
    cancelled: 0,
  }

  for (const item of results) {
    const status = normalizeImportRunStatus(item?.status)
    const hasProblem = hasGroupedRows
      ? Boolean(item?.hasProblem)
      : IMPORT_RUN_PROBLEM_STATUSES.has(status)
    const hasDedupRisk = hasGroupedRows
      ? Boolean(item?.hasDedupRisk)
      : (Array.isArray(item?.dedup_missing_fields) && item.dedup_missing_fields.length > 0)

    if (hasProblem) {
      counts.problem += 1
    }

    if (hasDedupRisk) {
      counts.dedup_risk += 1
    }

    if (status === 'created') {
      counts.created += 1
    } else if (status === 'updated') {
      counts.updated += 1
    } else if (status === 'failed') {
      counts.failed += 1
    } else if (IMPORT_RUN_SKIPPED_STATUSES.has(status)) {
      counts.skipped += 1
    } else if (status === 'cancelled') {
      counts.cancelled += 1
    }
  }

  return [
    { id: 'all', label: translateImporterUi('importer.run_filters.all', null, 'Все'), count: counts.all },
    { id: 'problem', label: translateImporterUi('importer.run_filters.problem', null, 'Проблемные'), count: counts.problem },
    { id: 'dedup_risk', label: translateImporterUi('importer.run_filters.dedup_risk', null, 'Риск дублей'), count: counts.dedup_risk },
    { id: 'created', label: translateImporterUi('importer.run_filters.created', null, 'Создано'), count: counts.created },
    { id: 'updated', label: translateImporterUi('importer.run_filters.updated', null, 'Обновлено'), count: counts.updated },
    { id: 'failed', label: translateImporterUi('importer.run_filters.failed', null, 'Ошибки'), count: counts.failed },
    { id: 'skipped', label: translateImporterUi('importer.run_filters.skipped', null, 'Пропущено'), count: counts.skipped },
    { id: 'cancelled', label: translateImporterUi('importer.run_filters.cancelled', null, 'Остановлено'), count: counts.cancelled },
  ]
}

export function resolveImportRunFilterId(importRunData, requestedFilterId = '', entityType = '') {
  const filters = buildImportRunStatusFilters(importRunData, entityType)
  const availableFilterIds = new Set(filters.filter((item) => Number(item?.count || 0) > 0).map((item) => item.id))
  const normalizedRequestedFilterId = String(requestedFilterId || '').trim()

  if (normalizedRequestedFilterId && availableFilterIds.has(normalizedRequestedFilterId)) {
    return normalizedRequestedFilterId
  }

  if (availableFilterIds.has('problem')) {
    return 'problem'
  }

  return 'all'
}

export function filterImportRunRows(rows, filterId = 'all') {
  const safeRows = Array.isArray(rows) ? rows : []
  const normalizedFilterId = String(filterId || '').trim() || 'all'

  if (normalizedFilterId === 'all') {
    return safeRows
  }

  if (normalizedFilterId === 'problem') {
    return safeRows.filter((row) => (
      row?.hasProblem === true
        || IMPORT_RUN_PROBLEM_STATUSES.has(normalizeImportRunStatus(row?.status))
    ))
  }

  if (normalizedFilterId === 'skipped') {
    return safeRows.filter((row) => IMPORT_RUN_SKIPPED_STATUSES.has(normalizeImportRunStatus(row?.status)))
  }

  if (normalizedFilterId === 'dedup_risk') {
    const localizedPrefix = translateImporterUi('importer.dedup_warning.fields_label', { fields: '' }, DEDUP_RISK_DETAILS_PREFIX).trim()
    return safeRows.filter((row) => (
      row?.hasDedupRisk === true
        || String(row?.details || '').includes(DEDUP_RISK_DETAILS_PREFIX)
        || (localizedPrefix && String(row?.details || '').includes(localizedPrefix))
    ))
  }

  return safeRows.filter((row) => normalizeImportRunStatus(row?.status) === normalizedFilterId)
}

export function buildImportRunProblemGroups(importRunData) {
  const groupsByKey = new Map()

  for (const item of Array.isArray(importRunData?.results) ? importRunData.results : []) {
    const status = normalizeImportRunStatus(item?.status)
    if (!IMPORT_RUN_PROBLEM_STATUSES.has(status)) {
      continue
    }

    const reason = normalizeImportRunReason(item)
    const key = `${status}:${reason}`
    const rowNumber = Number(item?.row_number || 0)
    const existingGroup = groupsByKey.get(key)

    if (existingGroup) {
      existingGroup.count += 1
      if (Number.isInteger(rowNumber) && rowNumber > 0) {
        existingGroup.rowNumbers.push(rowNumber)
      }
      if (!existingGroup.statuses.includes(status)) {
        existingGroup.statuses.push(status)
      }
      continue
    }

    groupsByKey.set(key, {
      key,
      label: getImportRunStatusLabel(status),
      reason,
      count: 1,
      rowNumbers: Number.isInteger(rowNumber) && rowNumber > 0 ? [rowNumber] : [],
      statuses: [status],
    })
  }

  return Array.from(groupsByKey.values()).sort((left, right) => {
    return (left.rowNumbers[0] || 0) - (right.rowNumbers[0] || 0)
  })
}

export function buildImportRunRetryState(importRunData) {
  const retryableRowNumbers = (Array.isArray(importRunData?.results) ? importRunData.results : [])
    .filter((item) => ['failed', 'skipped', 'cancelled'].includes(String(item?.status || '').trim()))
    .map((item) => Number(item?.row_number || 0))
    .filter((rowNumber) => Number.isInteger(rowNumber) && rowNumber > 0)

  return {
    retryableRows: retryableRowNumbers.length,
    hasRetryableRows: retryableRowNumbers.length > 0,
    retryableRowNumbers,
  }
}

function flattenFieldValue(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          return String(item.VALUE || item.value || '').trim()
        }
        return String(item || '').trim()
      })
      .filter(Boolean)
      .join(', ')
  }

  return String(value || '').trim()
}

function buildDuplicateMatchDetails(item) {
  const fields = (Array.isArray(item?.duplicate_match_fields) ? item.duplicate_match_fields : [])
    .map((field) => String(field || '').trim())
    .filter(Boolean)

  if (!fields.length) {
    return ''
  }

  const fieldsLabel = fields.map((field) => formatImporterFieldLabel(field)).join(', ')
  return translateImporterUi('importer.dedup_warning.match_label', { fields: fieldsLabel }, `Совпадение: ${fieldsLabel}`)
}

function normalizeLinkedRecord(item) {
  if (!item || typeof item !== 'object') {
    return null
  }

  const id = item?.id === undefined || item?.id === null || item?.id === ''
    ? ''
    : String(item.id)
  const title = String(item?.title || '').trim()
  const status = String(item?.status || '').trim()

  if (!id && !title && !status) {
    return null
  }

  return {
    id,
    title,
    status,
  }
}

function buildImportRunRecordId(item, linkedRecords) {
  const reportRecordId = String(item?.report_record_id || '').trim()
  if (reportRecordId) {
    return reportRecordId
  }

  const labels = getLinkedRecordSectionIds(linkedRecords)
    .map((sectionId) => {
      const linkedRecord = normalizeLinkedRecord(linkedRecords?.[sectionId])
      if (!linkedRecord?.id) {
        return ''
      }

      return `${getLinkedEntityDisplayMeta(sectionId).singular} ${linkedRecord.id}`
    })
    .filter(Boolean)

  if (labels.length > 0) {
    return labels.join(' · ')
  }

  return item?.record_id === undefined || item?.record_id === null || item?.record_id === ''
    ? '—'
    : String(item.record_id)
}

function buildLinkedImportRunDetails(linkedRecords) {
  return getLinkedRecordSectionIds(linkedRecords)
    .map((sectionId) => {
      const linkedRecord = normalizeLinkedRecord(linkedRecords?.[sectionId])
      if (!linkedRecord) {
        return ''
      }

      const displayMeta = getLinkedEntityDisplayMeta(sectionId)
      return [
        `${displayMeta.singular}:`,
        linkedRecord.title || displayMeta.emptyTitle,
      ].filter(Boolean).join(' ') + (linkedRecord.id ? ` · ID ${linkedRecord.id}` : '')
    })
    .filter(Boolean)
    .join(' · ')
}

function buildLinkedSummaryItem(sectionId, record, index) {
  const normalizedRecord = normalizeLinkedRecord(record)
  if (!normalizedRecord) {
    return null
  }

  const statusLabelMap = {
    created: translateImporterUi('importer.run_status.import_created', null, 'Создано'),
    updated: translateImporterUi('importer.run_status.import_updated', null, 'Обновлено'),
    existing: translateImporterUi('importer.run_status.import_existing', null, 'Найдено'),
  }

  return {
    key: `${sectionId}:${normalizedRecord.id || 'none'}:${index}`,
    title: normalizedRecord.title || translateImporterUi('importer.common.untitled', null, 'Без названия'),
    recordId: normalizedRecord.id || '—',
    statusLabel: statusLabelMap[normalizedRecord.status] || translateImporterUi('importer.run_status.import_processed', null, 'Обработано'),
  }
}

function buildDerivedImportRunSummary(results) {
  const safeResults = Array.isArray(results) ? results : []
  const createdIds = []
  const updatedIds = []
  let checkedRows = 0
  let createdRows = 0
  let updatedRows = 0
  let failedRows = 0
  let skippedRows = 0
  let cancelledRows = 0

  safeResults.forEach((item) => {
    const status = String(item?.status || '').trim()
    const recordId = item?.record_id

    if (status !== 'cancelled') {
      checkedRows += 1
    }

    if (status === 'created') {
      createdRows += 1
      if (recordId !== undefined && recordId !== null && recordId !== '') {
        createdIds.push(recordId)
      }
    } else if (status === 'updated') {
      updatedRows += 1
      if (recordId !== undefined && recordId !== null && recordId !== '') {
        updatedIds.push(recordId)
      }
    } else if (status === 'cancelled') {
      cancelledRows += 1
    }

    if (['failed', 'skipped'].includes(status)) {
      failedRows += 1
    }

    if (['skipped', 'skipped_duplicate'].includes(status)) {
      skippedRows += 1
    }
  })

  return {
    checked_rows: checkedRows,
    created_rows: createdRows,
    updated_rows: updatedRows,
    failed_rows: failedRows,
    skipped_rows: skippedRows,
    cancelled: cancelledRows > 0,
    cancelled_rows: cancelledRows,
    remaining_rows: cancelledRows,
    created_ids: createdIds,
    updated_ids: updatedIds,
  }
}

function hasOwnImportRunField(importRun, fieldName) {
  return Boolean(importRun) && Object.prototype.hasOwnProperty.call(importRun, fieldName)
}

export function shouldWaitForImportExecutionSnapshot(snapshot) {
  const summary = snapshot?.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {}
  const job = summary?.job && typeof summary.job === 'object' ? summary.job : {}
  const jobMode = String(job?.mode || '').trim().toLowerCase()
  const jobState = String(job?.state || '').trim().toLowerCase()
  const status = String(snapshot?.status || '').trim().toLowerCase()

  if (['completed', 'failed', 'cancelled'].includes(status)) {
    return false
  }

  if (status === 'running') {
    return true
  }

  return ['run', 'retry'].includes(jobMode) && ['queued', 'running'].includes(jobState)
}

export function shouldWaitForDryRunExecutionSnapshot(snapshot) {
  const summary = snapshot?.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {}
  const job = summary?.job && typeof summary.job === 'object' ? summary.job : {}
  const jobMode = String(job?.mode || '').trim().toLowerCase()
  const jobState = String(job?.state || '').trim().toLowerCase()

  return ['dry_run', 'sample_preview', 'preimport_scan'].includes(jobMode) && ['queued', 'running'].includes(jobState)
}

export function buildDryRunSummaryFromSessionSnapshot(snapshot, options = {}) {
  const summary = snapshot?.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {}
  const preferredMode = String(options?.preferredMode || '').trim().toLowerCase()
  const rawDryRun = (
    preferredMode === 'sample_preview'
      ? summary?.sample_preview || summary?.dry_run
      : preferredMode === 'preimport_scan'
        ? summary?.preimport_scan || summary?.dry_run
        : summary?.dry_run
  )
  const dryRun = rawDryRun && typeof rawDryRun === 'object' ? rawDryRun : null

  if (!dryRun) {
    return null
  }

  return {
    session_id: String(snapshot?.session_id || snapshot?.id || ''),
    status: String(snapshot?.status || ''),
    ...dryRun,
  }
}

function normalizePerRowDedupDecision(value) {
  const normalizedValue = String(value || '').trim().toLowerCase()
  return ['create', 'update', 'skip'].includes(normalizedValue) ? normalizedValue : ''
}

function normalizePerRowDedupDecisionMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  return Object.entries(value).reduce((result, [entityId, entityDecision]) => {
    const normalizedDecision = normalizePerRowDedupDecision(entityDecision)
    const normalizedEntityId = String(entityId || '').trim().toLowerCase()
    if (normalizedEntityId && normalizedDecision) {
      result[normalizedEntityId] = normalizedDecision
    }
    return result
  }, {})
}

function resolvePendingLinkedEntityIds(item) {
  if (!item || typeof item !== 'object') {
    return []
  }

  const linkedSummary = item?.linked && typeof item.linked === 'object' ? item.linked : {}
  return Object.entries(linkedSummary)
    .filter(([, entityMeta]) => (
      entityMeta
      && typeof entityMeta === 'object'
      && Array.isArray(entityMeta.duplicate_match_fields)
      && entityMeta.duplicate_match_fields.length > 0
    ))
    .map(([entityId]) => String(entityId || '').trim().toLowerCase())
    .filter(Boolean)
}

export function buildResolvedDryRunSummary(dryRunData, perRowDecisions = {}) {
  if (!dryRunData || typeof dryRunData !== 'object') {
    return null
  }

  const normalizedDecisions = perRowDecisions && typeof perRowDecisions === 'object' ? perRowDecisions : {}
  const rawResults = Array.isArray(dryRunData?.results) ? dryRunData.results : []
  const results = rawResults.map((item) => {
    if (!item || typeof item !== 'object' || String(item?.status || '').trim() !== 'pending_decision') {
      return item
    }

    const rowNumberKey = String(item?.row_number || '')
    const rowDecision = normalizedDecisions[rowNumberKey]
    const decision = normalizePerRowDedupDecision(rowDecision)
    const entityDecisions = normalizePerRowDedupDecisionMap(rowDecision)
    const pendingLinkedEntityIds = resolvePendingLinkedEntityIds(item)

    if (!decision && pendingLinkedEntityIds.length > 0) {
      const unresolvedEntityIds = pendingLinkedEntityIds.filter((entityId) => !entityDecisions[entityId])
      if (unresolvedEntityIds.length > 0) {
        return item
      }

      if (pendingLinkedEntityIds.some((entityId) => entityDecisions[entityId] === 'skip')) {
        return {
          ...item,
          status: 'skipped_duplicate',
          error: 'Duplicate skipped by user decision',
        }
      }

      if (pendingLinkedEntityIds.some((entityId) => entityDecisions[entityId] === 'update')) {
        return {
          ...item,
          status: 'ready_update',
        }
      }

      return {
        ...item,
        status: 'ready',
      }
    }

    if (!decision) {
      return item
    }

    if (decision === 'update') {
      return {
        ...item,
        status: 'ready_update',
      }
    }

    if (decision === 'skip') {
      return {
        ...item,
        status: 'skipped_duplicate',
        error: 'Duplicate skipped by user decision',
      }
    }

    return {
      ...item,
      status: 'ready',
    }
  })

  let readyRows = 0
  let readyCreateRows = 0
  let readyUpdateRows = 0
  let skippedRows = 0
  let pendingDecisionRows = 0

  for (const item of results) {
    const status = String(item?.status || '').trim()
    if (status === 'ready') {
      readyRows += 1
      readyCreateRows += 1
      continue
    }
    if (status === 'ready_update') {
      readyRows += 1
      readyUpdateRows += 1
      continue
    }
    if (status === 'pending_decision') {
      pendingDecisionRows += 1
      continue
    }
    if (['skipped', 'skipped_duplicate'].includes(status)) {
      skippedRows += 1
    }
  }

  return {
    ...dryRunData,
    ready_rows: readyRows,
    ready_create_rows: readyCreateRows,
    ready_update_rows: readyUpdateRows,
    skipped_rows: skippedRows,
    pending_decision_rows: pendingDecisionRows,
    results,
  }
}

export function buildImportRunSummaryFromSessionSnapshot(snapshot) {
  const summary = snapshot?.summary && typeof snapshot.summary === 'object' ? snapshot.summary : {}
  const rawImportRun = summary?.import_run
  const importRun = rawImportRun && typeof rawImportRun === 'object' ? rawImportRun : {}
  const results = Array.isArray(importRun.results) ? importRun.results : []
  const derivedSummary = buildDerivedImportRunSummary(results)
  const retryRuns = Array.isArray(summary?.retry_runs) ? summary.retry_runs : []
  const latestRetryRun = retryRuns.length > 0 && retryRuns[retryRuns.length - 1] && typeof retryRuns[retryRuns.length - 1] === 'object'
    ? retryRuns[retryRuns.length - 1]
    : null
  const processedRows = Number(snapshot?.processed_rows || 0)
  const successfulRows = Number(snapshot?.successful_rows || 0)
  const failedRows = Number(snapshot?.failed_rows || 0)
  const totalRows = Number(importRun.total_rows || snapshot?.total_rows || 0)
  const normalizedStatus = String(snapshot?.status || '').trim().toLowerCase()
  const isCancelledSession = normalizedStatus === 'cancelled'
  const hasSessionLevelCounters = processedRows > 0 || successfulRows > 0 || failedRows > 0

  if (!rawImportRun && !hasSessionLevelCounters) {
    return null
  }

  const updatedRows = hasOwnImportRunField(importRun, 'updated_rows')
    ? Number(importRun.updated_rows || 0)
    : results.length > 0
      ? derivedSummary.updated_rows
      : 0
  const createdRowsFallback = Math.max(0, successfulRows - updatedRows)

  return {
    ...importRun,
    session_id: String(snapshot?.session_id || snapshot?.id || ''),
    status: String(snapshot?.status || ''),
    retried_rows: Array.isArray(latestRetryRun?.results) ? latestRetryRun.results.length : 0,
    retry_result: latestRetryRun,
    checked_rows: hasOwnImportRunField(importRun, 'checked_rows')
      ? Number(importRun.checked_rows || 0)
      : results.length > 0
        ? derivedSummary.checked_rows
        : processedRows,
    created_rows: hasOwnImportRunField(importRun, 'created_rows')
      ? Number(importRun.created_rows || 0)
      : results.length > 0
        ? derivedSummary.created_rows
        : createdRowsFallback,
    updated_rows: updatedRows,
    failed_rows: hasOwnImportRunField(importRun, 'failed_rows')
      ? Number(importRun.failed_rows || 0)
      : results.length > 0
        ? derivedSummary.failed_rows
        : failedRows,
    skipped_rows: hasOwnImportRunField(importRun, 'skipped_rows')
      ? Number(importRun.skipped_rows || 0)
      : results.length > 0
        ? derivedSummary.skipped_rows
        : 0,
    cancelled: hasOwnImportRunField(importRun, 'cancelled')
      ? Boolean(importRun.cancelled)
      : results.length > 0
        ? derivedSummary.cancelled
        : isCancelledSession,
    cancelled_rows: hasOwnImportRunField(importRun, 'cancelled_rows')
      ? Number(importRun.cancelled_rows || 0)
      : results.length > 0
        ? derivedSummary.cancelled_rows
        : isCancelledSession
          ? Math.max(0, totalRows - processedRows)
          : 0,
    remaining_rows: hasOwnImportRunField(importRun, 'remaining_rows')
      ? Number(importRun.remaining_rows || 0)
      : results.length > 0
        ? derivedSummary.remaining_rows
        : isCancelledSession
          ? Math.max(0, totalRows - processedRows)
          : 0,
    created_ids: Array.isArray(importRun.created_ids) ? importRun.created_ids : derivedSummary.created_ids,
    updated_ids: Array.isArray(importRun.updated_ids) ? importRun.updated_ids : derivedSummary.updated_ids,
    results,
  }
}

export function buildImportRunCompletionNotice(importRunData, { mode = 'run' } = {}) {
  const normalizedMode = String(mode || '').trim().toLowerCase() === 'retry' ? 'retry' : 'run'
  const fatalError = String(importRunData?.fatal_error || '').trim()

  if (fatalError) {
    return {
      type: 'error',
      message: fatalError,
    }
  }

  if (String(importRunData?.status || '').trim().toLowerCase() === 'running') {
    const checkedCount = Number(importRunData?.checked_rows || 0).toLocaleString('ru-RU')
    return {
      type: 'success',
      message: translateImporterUi('importer.run_completion.background', { count: checkedCount }, `Импорт продолжает выполняться в фоне. Уже обработано ${checkedCount} строк.`),
    }
  }

  if (String(importRunData?.status || '').trim().toLowerCase() === 'cancelled') {
    const remainingCount = Number(importRunData?.remaining_rows || 0)
    return {
      type: 'success',
      message: normalizedMode === 'retry'
        ? translateImporterUi('importer.run_completion.stopped_retry', { count: remainingCount }, `Повтор остановлен. Не запущено строк: ${remainingCount}.`)
        : translateImporterUi('importer.run_completion.stopped', { count: remainingCount }, `Импорт остановлен. Не запущено строк: ${remainingCount}.`),
    }
  }

  if (normalizedMode === 'retry') {
    const failedCount = Number(importRunData?.failed_rows || 0)
    const retriedCount = Number(importRunData?.retried_rows || 0)
    return {
      type: 'success',
      message: failedCount > 0
        ? translateImporterUi('importer.run_completion.retried_ok', { count: failedCount }, `Повтор выполнен. Осталось неуспешных строк: ${failedCount}.`)
        : translateImporterUi('importer.run_completion.retried', { count: retriedCount }, `Повтор выполнен. Обработано строк: ${retriedCount}.`),
    }
  }

  return {
    type: 'success',
    message: Number(importRunData?.failed_rows || 0) > 0
      ? translateImporterUi('importer.run_completion.done_issues', null, 'Импорт завершен. Часть строк требует внимания.')
      : translateImporterUi('importer.run_completion.done_ok', null, 'Импорт завершен. Все строки обработаны.'),
  }
}

export function buildLinkedImportRunSummary(importRunData, { pageSize = 5, maxPages = 3 } = {}) {
  const cappedPageSize = Math.max(1, Number(pageSize || 0))
  const cappedMaxPages = Math.max(1, Number(maxPages || 0))
  const maxItemsPerSection = cappedPageSize * cappedMaxPages
  const results = Array.isArray(importRunData?.results) ? importRunData.results : []

  const sectionIds = Array.from(new Set(results.flatMap((item) => getLinkedRecordSectionIds(item?.linked_records))))
  const sectionDefinitions = sectionIds.map((sectionId) => ({
    id: sectionId,
    title: getLinkedEntityDisplayMeta(sectionId).plural,
  }))

  const sections = sectionDefinitions
    .map((section) => {
      const allItems = results
        .map((item, index) => buildLinkedSummaryItem(section.id, item?.linked_records?.[section.id], index))
        .filter(Boolean)

      if (!allItems.length) {
        return null
      }

      return {
        id: section.id,
        title: section.title,
        total: allItems.length,
        pageSize: cappedPageSize,
        pageCount: Math.min(Math.ceil(allItems.length / cappedPageSize), cappedMaxPages),
        hasOverflow: allItems.length > maxItemsPerSection,
        items: allItems.slice(0, maxItemsPerSection),
      }
    })
    .filter(Boolean)

  const hasOverflow = sections.some((section) => section.hasOverflow)

  return {
    hasSummary: sections.length > 0,
    sections,
    hasOverflow,
    overflowMessage: hasOverflow
      ? translateImporterUi('importer.run_completion.first_n', null, 'Показаны первые 15 элементов. Остальные детали доступны в CSV-отчете.')
      : '',
  }
}

function formatDedupFieldLabel(fieldId) {
  return formatImporterFieldLabel(fieldId)
}

function formatRowCountLabel(count) {
  const normalizedCount = Number(count || 0)
  const mod10 = normalizedCount % 10
  const mod100 = normalizedCount % 100

  if (mod10 === 1 && mod100 !== 11) {
    return translateImporterUi('importer.dedup_warning.rows_1', null, 'строке')
  }

  return translateImporterUi('importer.dedup_warning.rows_2', null, 'строках')
}

export function buildDedupWeakeningNotice(data) {
  const warnings = (Array.isArray(data?.results) ? data.results : [])
    .map((item) => {
      const missingFields = (Array.isArray(item?.dedup_missing_fields) ? item.dedup_missing_fields : [])
        .map((field) => String(field || '').trim())
        .filter(Boolean)
      const rowNumber = Number(item?.row_number || 0)

      if (!missingFields.length || !Number.isInteger(rowNumber) || rowNumber <= 0) {
        return null
      }

      return {
        rowNumber,
        missingFields,
      }
    })
    .filter(Boolean)

  if (!warnings.length) {
    return {
      hasWarnings: false,
      count: 0,
      title: '',
      description: '',
      fieldsLabel: '',
      rowsLabel: '',
      rowNumbers: [],
    }
  }

  const uniqueFields = Array.from(new Set(warnings.flatMap((item) => item.missingFields)))
    .sort((left, right) => {
      const priority = ['EMAIL', 'PHONE', 'TITLE']
      const leftIndex = priority.indexOf(left)
      const rightIndex = priority.indexOf(right)

      if (leftIndex === -1 && rightIndex === -1) {
        return left.localeCompare(right)
      }

      if (leftIndex === -1) {
        return 1
      }

      if (rightIndex === -1) {
        return -1
      }

      return leftIndex - rightIndex
    })
  const rowNumbers = warnings.map((item) => item.rowNumber)

  return {
    hasWarnings: true,
    count: warnings.length,
    title: translateImporterUi('importer.dedup_warning.title', { count: warnings.length, rows: formatRowCountLabel(warnings.length) }, `Неполный поиск дублей в ${warnings.length} ${formatRowCountLabel(warnings.length)}`),
    description: translateImporterUi('importer.dedup_warning.desc', null, 'Поиск дублей выполнен не по всем выбранным полям.'),
    fieldsLabel: uniqueFields.map((field) => formatDedupFieldLabel(field)).join(', '),
    rowsLabel: rowNumbers.join(', '),
    rowNumbers,
  }
}

function buildDedupMissingDetails(item) {
  const fields = (Array.isArray(item?.dedup_missing_fields) ? item.dedup_missing_fields : [])
    .map((field) => String(field || '').trim())
    .filter(Boolean)

  if (!fields.length) {
    return ''
  }

  const fieldsLabel = fields.map((field) => formatImporterFieldLabel(field)).join(', ')
  return translateImporterUi('importer.dedup_warning.fields_label', { fields: fieldsLabel }, `Неполный поиск дублей: ${fieldsLabel}`)
}

function buildFlatDryRunRows(dryRunData, catalogFields = []) {
  const fieldIndex = new Map(
    (Array.isArray(catalogFields) ? catalogFields : [])
      .filter((f) => f && typeof f === 'object' && String(f.id || '').trim())
      .map((f) => [String(f.id || '').trim().toUpperCase(), f]),
  )
  return (Array.isArray(dryRunData?.results) ? dryRunData.results : []).map((item) => {
    const fields = item?.fields && typeof item.fields === 'object' ? item.fields : {}
    const details = Object.entries(fields)
      .map(([key, value]) => {
        const normalizedValue = flattenFieldValue(value)
        const fieldTitle = fieldIndex.get(String(key || '').trim().toUpperCase())?.title || ''
        return normalizedValue ? `${formatImporterFieldLabel(key, fieldTitle)}: ${normalizedValue}` : ''
      })
      .filter(Boolean)
      .join(' · ')
    const duplicateMatchDetails = buildDuplicateMatchDetails(item)
    const dedupMissingDetails = buildDedupMissingDetails(item)
    const errorDetails = String(item?.error || '').trim()

    return {
      key: `${Number(item?.row_number || 0)}:${String(item?.status || '')}`,
      rowNumber: Number(item?.row_number || 0),
      status: String(item?.status || ''),
      statusLabel: getDryRunStatusLabel(item?.status),
      details: [details || errorDetails, duplicateMatchDetails, dedupMissingDetails].filter(Boolean).join(' · ') || '—',
    }
  })
}

export function buildDryRunRows(dryRunData, entityType = '', fields = []) {
  if (isLinkedImportEntityType(entityType)) {
    const groupedRows = buildGroupedLinkedDryRunRows(dryRunData, entityType)
    if (groupedRows.length > 0) {
      return groupedRows
    }
  }

  return buildFlatDryRunRows(dryRunData, fields)
}

export function buildSessionHistoryRows(sessions) {
  const statusFallbacks = {
    draft: 'Черновик',
    uploaded: 'Файл загружен',
    validated: 'Проверено',
    ready: 'Готово',
    running: 'В процессе',
    completed: 'Завершено',
    failed: 'Ошибка',
    cancelled: 'Отменено',
  }
  const getSessionStatusLabel = (status) => {
    const normalizedStatus = String(status || '').trim()
    const fallback = statusFallbacks[normalizedStatus]
    if (!fallback) {
      return normalizedStatus || '—'
    }
    return translateImporterUi(`importer.session_status.${normalizedStatus}`, null, fallback)
  }

  const buildResultMeta = (status) => {
    const normalizedStatus = String(status || '').trim()
    if (normalizedStatus === 'completed') {
      return {
        resultLabel: translateImporterUi('importer.session_status.result_ok', null, 'Успех'),
        resultTone: 'success',
      }
    }
    if (normalizedStatus === 'failed') {
      return {
        resultLabel: translateImporterUi('importer.session_status.result_fail', null, 'Ошибка'),
        resultTone: 'danger',
      }
    }
    if (normalizedStatus === 'cancelled') {
      return {
        resultLabel: translateImporterUi('importer.session_status.result_stopped', null, 'Остановлен'),
        resultTone: 'warning',
      }
    }
    if (normalizedStatus === 'running') {
      return {
        resultLabel: translateImporterUi('importer.session_status.result_running', null, 'В процессе'),
        resultTone: 'info',
      }
    }

    return {
      resultLabel: getSessionStatusLabel(normalizedStatus),
      resultTone: 'neutral',
    }
  }

  const formatUpdatedAtLabel = (value) => {
    const normalizedValue = String(value || '').trim()
    const match = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
    if (!match) {
      return normalizedValue || '—'
    }

    const [, year, month, day, hour, minute] = match
    return `${day}.${month}.${year} ${hour}:${minute}`
  }

  const buildActionLabel = (status) => {
    const normalizedStatus = String(status || '').trim()

    if (['draft', 'uploaded', 'validated', 'ready', 'running'].includes(normalizedStatus)) {
      return translateImporterUi('importer.session_status.action_continue', null, 'Продолжить')
    }

    return translateImporterUi('importer.session_status.action_open', null, 'Открыть')
  }

  const buildCounters = (session) => {
    const importRun = session?.summary && typeof session.summary === 'object' ? session.summary.import_run : null
    if (importRun && typeof importRun === 'object') {
      return {
        created: Number(importRun.created_rows || 0),
        updated: Number(importRun.updated_rows || 0),
        skipped: Number(importRun.skipped_rows || 0),
        failed: Number(importRun.failed_rows || 0),
        total: Number(importRun.total_rows || session?.total_rows || 0),
        hasData: true,
      }
    }
    const fallbackTotal = Number(session?.total_rows || 0)
    const fallbackSuccess = Number(session?.successful_rows || 0)
    const fallbackFailed = Number(session?.failed_rows || 0)
    if (fallbackTotal > 0 || fallbackSuccess > 0 || fallbackFailed > 0) {
      return {
        created: fallbackSuccess,
        updated: 0,
        skipped: 0,
        failed: fallbackFailed,
        total: fallbackTotal || fallbackSuccess + fallbackFailed,
        hasData: true,
      }
    }
    return { created: 0, updated: 0, skipped: 0, failed: 0, total: 0, hasData: false }
  }

  const buildSourceFormat = (session) => {
    const raw = String(session?.source_format || session?.file_type || '').trim().toLowerCase()
    if (raw === 'csv') return { sourceFormat: 'csv', sourceFormatLabel: 'CSV' }
    if (raw === 'xlsx' || raw === 'excel') return { sourceFormat: 'xlsx', sourceFormatLabel: 'Excel' }
    const filename = String(session?.original_filename || '').toLowerCase()
    if (filename.endsWith('.csv')) return { sourceFormat: 'csv', sourceFormatLabel: 'CSV' }
    return { sourceFormat: 'xlsx', sourceFormatLabel: 'Excel' }
  }

  return (Array.isArray(sessions) ? sessions : []).map((session) => {
    const status = String(session?.status || '').trim()
    const resultMeta = buildResultMeta(status)
    const updatedAt = String(session?.updated_at || '').trim() || '—'
    const counters = buildCounters(session)
    const { sourceFormat, sourceFormatLabel } = buildSourceFormat(session)

    return {
      key: String(session?.id || ''),
      fileName: String(session?.original_filename || '').trim() || translateImporterUi('importer.session_status.unnamed', null, 'Без имени'),
      status,
      entityType: getImportEntityLabel(session?.entity_type, session?.entity_config),
      statusLabel: getSessionStatusLabel(status),
      resultLabel: resultMeta.resultLabel,
      resultTone: resultMeta.resultTone,
      actionLabel: buildActionLabel(status),
      counters,
      sourceFormat,
      sourceFormatLabel,
      updatedAt,
      updatedAtLabel: formatUpdatedAtLabel(updatedAt),
    }
  })
}

export function buildCollapsibleHistoryState(items, { expanded = false, collapsedCount = 2 } = {}) {
  const safeItems = Array.isArray(items) ? items : []
  const safeCollapsedCount = Math.max(1, Number(collapsedCount || 0))
  const canExpand = safeItems.length > safeCollapsedCount

  return {
    visibleItems: expanded || !canExpand ? safeItems : safeItems.slice(0, safeCollapsedCount),
    hiddenCount: canExpand ? safeItems.length - safeCollapsedCount : 0,
    canExpand,
  }
}

export function getWizardAdvanceMode(step, maxAvailableStep) {
  const normalizedStep = Number(step || 0)
  const normalizedMaxStep = Number(maxAvailableStep || 0)

  if (normalizedStep >= 7 && normalizedMaxStep >= 7) {
    return 'finish'
  }

  if (normalizedStep < normalizedMaxStep) {
    return 'next'
  }

  return 'disabled'
}

export function canAdvanceWizard(step, maxAvailableStep, { hasMissingRequiredFields = false } = {}) {
  if (getWizardAdvanceMode(step, maxAvailableStep) === 'disabled') {
    return false
  }

  if (Number(step || 0) === 4 && hasMissingRequiredFields) {
    return false
  }

  return true
}

export function getWizardNextLabel(step) {
  const normalizedStep = Number(step || 0)
  const labels = {
    2: 'Структура',
    3: 'Предпросмотр',
    4: 'Соответствие полей',
    5: 'Обработка дублей',
    6: 'Проверка данных',
    7: 'Результат импорта',
  }

  if (normalizedStep >= 7) {
    return translateImporterUi('importer.wizard_next.finish', null, 'Финиш')
  }

  const nextStep = normalizedStep + 1
  const stepLabel = translateImporterUi(
    `importer.wizard_next.step${nextStep}`,
    null,
    labels[nextStep] || 'Следующий шаг',
  )
  const prefix = translateImporterUi('importer.wizard_next.prefix', null, 'Далее:').trim()
  return `${prefix} ${stepLabel}`
}

export function buildMigrationStatusBadge({
  sessionId,
  busyAction,
  errorMessage,
  validationIssueCount,
  importRunFailedRows,
} = {}) {
  if (
    String(errorMessage || '').trim().length > 0
    || Number(validationIssueCount || 0) > 0
    || Number(importRunFailedRows || 0) > 0
  ) {
    return {
      label: translateImporterUi('importer.status_badge.error', null, 'Ошибка'),
      tone: 'error',
    }
  }

  if (String(busyAction || '').trim().length > 0) {
    return {
      label: translateImporterUi('importer.status_badge.busy', null, 'В процессе'),
      tone: 'busy',
    }
  }

  if (String(sessionId || '').trim().length > 0) {
    return {
      label: translateImporterUi('importer.status_badge.ok', null, 'Все в порядке'),
      tone: 'ok',
    }
  }

  return {
    label: translateImporterUi('importer.status_badge.idle', null, 'Ожидает запуска'),
    tone: 'idle',
  }
}

export function buildImporterPermissionState(payload = {}) {
  const requestedPermissions = new Set(
    (Array.isArray(payload?.permissions) ? payload.permissions : [])
      .map((permission) => String(permission || '').trim())
      .filter((permission) => IMPORTER_PERMISSION_CODES.includes(permission)),
  )

  const role = String(payload?.role || '').trim() || null
  const isPortalAdmin = Boolean(payload?.isPortalAdmin)
  const hasDeclaredAccessState = role !== null || requestedPermissions.size > 0 || isPortalAdmin
  const permissions = hasDeclaredAccessState
    ? requestedPermissions
    : new Set(IMPORTER_PERMISSION_CODES)
  const effectiveRole = hasDeclaredAccessState ? role : 'portal_admin'
  const effectiveIsPortalAdmin = hasDeclaredAccessState ? isPortalAdmin : true

  return {
    role: effectiveRole,
    isPortalAdmin: effectiveIsPortalAdmin,
    permissions: Array.from(permissions),
    canManageRoles: permissions.has('roles.manage'),
    canManageTemplates: permissions.has('templates.manage'),
    canCreateSessions: permissions.has('sessions.create'),
    canEditSessions: permissions.has('sessions.edit_own'),
    canViewSessions: permissions.has('sessions.view'),
    canRunSessions: permissions.has('sessions.run'),
    canCancelSessions: permissions.has('sessions.cancel'),
    canViewReports: permissions.has('reports.view'),
    isReadOnly: permissions.has('sessions.view') && !permissions.has('sessions.create') && !permissions.has('sessions.edit_own') && !permissions.has('sessions.run'),
  }
}

export function buildRoleAssignmentsRows(items) {
  const roleLabels = {
    operator: 'Оператор',
    viewer: 'Только просмотр',
  }

  return (Array.isArray(items) ? items : []).map((item) => {
    const role = String(item?.role || '').trim()

    return {
      key: String(item?.id || `${item?.b24_user_id || ''}:${role}`),
      userId: String(item?.b24_user_id || '').trim() || '—',
      role,
      roleLabel: localizeRu(roleLabels[role]) || role || '—',
      grantedByUserId: String(item?.granted_by_b24_user_id || '').trim() || '—',
      updatedAt: String(item?.updated_at || '').trim() || '—',
    }
  })
}

export function buildRoleAssignmentPayload({ userId, role } = {}) {
  const normalizedUserId = String(userId || '').trim()
  const parsedUserId = Number.parseInt(normalizedUserId, 10)
  if (!normalizedUserId || !Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    throw new Error(localizeRu('Укажите корректный Bitrix user ID'))
  }

  const normalizedRole = String(role || '').trim()
  if (!ASSIGNABLE_IMPORTER_ROLES.includes(normalizedRole)) {
    throw new Error(localizeRu('Выберите корректную роль'))
  }

  return {
    b24_user_id: parsedUserId,
    role: normalizedRole,
  }
}
