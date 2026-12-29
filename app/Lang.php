<?php
declare(strict_types=1);

namespace StaticLite;

final class Lang
{
    public const LANGS = ['ru', 'en', 'es', 'zh'];

    private static string $lang = 'en';

    private const TABLE = [
        'Некорректный список переменных.' => [
            'en' => 'Invalid variable list.',
            'es' => 'Lista de variables no válida.',
            'zh' => '变量列表无效。',
        ],
        'Начните имя с латинской буквы. Допустимы латинские буквы, цифры и подчёркивание, до 64 символов.' => [
            'en' => 'Start the name with a Latin letter. Use up to 64 Latin letters, digits or underscores.',
            'es' => 'Empiece el nombre con una letra latina. Use hasta 64 letras latinas, números o guiones bajos.',
            'zh' => '名称须以英文字母开头，只能包含英文字母、数字及下划线，最多 64 个字符。',
        ],
        'Имя «{name}» занято полем паспорта.' => [
            'en' => 'The name “{name}” is reserved for a site field.',
            'es' => 'El nombre «{name}» está reservado para un campo del sitio.',
            'zh' => '名称“{name}”已被站点字段占用。',
        ],
        'Имя «{name}» указано дважды.' => [
            'en' => 'The name “{name}” appears twice.',
            'es' => 'El nombre «{name}» está duplicado.',
            'zh' => '名称“{name}”重复。',
        ],
        'Переменные изменились в другой вкладке. Обновите паспорт сайта.' => [
            'en' => 'Variables were changed in another tab. Reload the site passport.',
            'es' => 'Las variables cambiaron en otra pestaña. Vuelva a cargar la ficha del sitio.',
            'zh' => '其他标签页已更改变量。请重新加载站点信息。',
        ],
        'Свои переменные' => [
            'en' => 'Custom variables',
            'es' => 'Variables personalizadas',
            'zh' => '自定义变量',
        ],
        'Не удалось определить папку сайта. Разместите папку StaticLiteCMS внутри корня сайта.' => [
            'en' => 'Could not locate the site root. Place the StaticLiteCMS folder inside your site root.',
            'es' => 'No se pudo determinar la carpeta del sitio. Coloque la carpeta StaticLiteCMS dentro de la raíz del sitio.',
            'zh' => '无法确定网站根目录。请将 StaticLiteCMS 文件夹放在网站根目录内。',
        ],
        'Внутренняя ошибка сервера. Подробности записаны в storage/php-error.log.' => [
            'en' => 'Internal server error. Details were written to storage/php-error.log.',
            'es' => 'Error interno del servidor. Los detalles se guardaron en storage/php-error.log.',
            'zh' => '服务器内部错误。详细信息已写入 storage/php-error.log。',
        ],
        'Не удалось сформировать ответ сервера.' => [
            'en' => 'Could not build the server response.',
            'es' => 'No se pudo generar la respuesta del servidor.',
            'zh' => '无法生成服务器响应。',
        ],
        '{n} МБ' => ['en' => '{n} MB', 'es' => '{n} MB', 'zh' => '{n} MB'],
        '{n} КБ' => ['en' => '{n} KB', 'es' => '{n} KB', 'zh' => '{n} KB'],
        'StaticLiteCMS не может запуститься' => [
            'en' => 'StaticLiteCMS cannot start',
            'es' => 'StaticLiteCMS no puede iniciarse',
            'zh' => 'StaticLiteCMS 无法启动',
        ],
        'Папка storage внутри StaticLiteCMS недоступна для записи. Выдайте ей права 755 (или 775) и обновите страницу.' => [
            'en' => 'The storage folder inside StaticLiteCMS is not writable. Grant it 755 (or 775) permissions and reload the page.',
            'es' => 'La carpeta storage dentro de StaticLiteCMS no tiene permiso de escritura. Asígnela permisos 755 (o 775) y actualice la página.',
            'zh' => 'StaticLiteCMS 内的 storage 文件夹不可写。请授予 755（或 775）权限并刷新页面。',
        ],
        'Для работы панели нужен включённый JavaScript.' => [
            'en' => 'JavaScript must be enabled to use the panel.',
            'es' => 'Para usar el panel es necesario tener JavaScript activado.',
            'zh' => '需要启用 JavaScript 才能使用面板。',
        ],
        'Не удалось создать папку хранилища. Проверьте права на StaticLiteCMS/storage.' => [
            'en' => 'Could not create the storage folder. Check permissions on StaticLiteCMS/storage.',
            'es' => 'No se pudo crear la carpeta de almacenamiento. Compruebe los permisos de StaticLiteCMS/storage.',
            'zh' => '无法创建存储文件夹。请检查 StaticLiteCMS/storage 的权限。',
        ],
        'Не удалось сохранить служебные данные.' => [
            'en' => 'Could not save service data.',
            'es' => 'No se pudieron guardar los datos del servicio.',
            'zh' => '无法保存服务数据。',
        ],
        'Не удалось записать файл. Проверьте права доступа.' => [
            'en' => 'Could not write the file. Check permissions.',
            'es' => 'No se pudo escribir el archivo. Compruebe los permisos.',
            'zh' => '无法写入文件。请检查权限。',
        ],
        'Версия не найдена. Возможно, она уже удалена.' => [
            'en' => 'Version not found. It may have already been deleted.',
            'es' => 'No se encontró la versión. Puede que ya se haya eliminado.',
            'zh' => '未找到该版本，可能已被删除。',
        ],
        'Не удалось прочитать версию файла.' => [
            'en' => 'Could not read the file version.',
            'es' => 'No se pudo leer la versión del archivo.',
            'zh' => '无法读取文件版本。',
        ],
        'Не удалось упаковать файл для корзины.' => [
            'en' => 'Could not pack the file for the trash.',
            'es' => 'No se pudo empaquetar el archivo para la papelera.',
            'zh' => '无法为回收站打包文件。',
        ],
        'Элемент корзины не найден.' => [
            'en' => 'Trash item not found.',
            'es' => 'No se encontró el elemento en la papelera.',
            'zh' => '未找到回收站项目。',
        ],
        'Не удалось прочитать файл из корзины.' => [
            'en' => 'Could not read the file from the trash.',
            'es' => 'No se pudo leer el archivo de la papelera.',
            'zh' => '无法从回收站读取文件。',
        ],
        'Файл {path} уже существует.' => [
            'en' => 'File {path} already exists.',
            'es' => 'El archivo {path} ya existe.',
            'zh' => '文件 {path} 已存在。',
        ],
        'Не найден шаблон contacts.php.' => [
            'en' => 'contacts.php template was not found.',
            'es' => 'No se encontró la plantilla contacts.php.',
            'zh' => '未找到 contacts.php 模板。',
        ],
        'Панель ещё не настроена.' => [
            'en' => 'The panel has not been set up yet.',
            'es' => 'El panel aún no está configurado.',
            'zh' => '面板尚未设置。',
        ],
        'Сессия истекла. Войдите снова.' => [
            'en' => 'Your session has expired. Please sign in again.',
            'es' => 'La sesión ha caducado. Inicie sesión de nuevo.',
            'zh' => '会话已过期，请重新登录。',
        ],
        'Проверка безопасности не пройдена. Обновите страницу и повторите действие.' => [
            'en' => 'Security check failed. Reload the page and try again.',
            'es' => 'Falló la comprobación de seguridad. Actualice la página e inténtelo de nuevo.',
            'zh' => '安全检查失败。请刷新页面后重试。',
        ],
        'Метод не поддерживается.' => [
            'en' => 'Method not supported.',
            'es' => 'Método no compatible.',
            'zh' => '不支持该方法。',
        ],
        'Панель уже настроена. Войдите с паролем.' => [
            'en' => 'The panel is already configured. Sign in with your password.',
            'es' => 'El panel ya está configurado. Inicie sesión con su contraseña.',
            'zh' => '面板已配置，请使用密码登录。',
        ],
        'Пароли не совпадают.' => [
            'en' => 'Passwords do not match.',
            'es' => 'Las contraseñas no coinciden.',
            'zh' => '两次输入的密码不一致。',
        ],
        'Панель ещё не настроена. Задайте пароль.' => [
            'en' => 'The panel has not been set up yet. Create a password.',
            'es' => 'El panel aún no está configurado. Cree una contraseña.',
            'zh' => '面板尚未设置，请先创建密码。',
        ],
        'Слишком много попыток входа. Повторите через {n} сек.' => [
            'en' => 'Too many sign-in attempts. Try again in {n} sec.',
            'es' => 'Demasiados intentos de inicio de sesión. Inténtelo de nuevo en {n} s.',
            'zh' => '登录尝试次数过多，请在 {n} 秒后重试。',
        ],
        'Неверный пароль.' => ['en' => 'Incorrect password.', 'es' => 'Contraseña incorrecta.', 'zh' => '密码错误。'],
        'Текущий пароль указан неверно.' => [
            'en' => 'The current password is incorrect.',
            'es' => 'La contraseña actual es incorrecta.',
            'zh' => '当前密码不正确。',
        ],
        'Новый пароль и повтор не совпадают.' => [
            'en' => 'The new password and its confirmation do not match.',
            'es' => 'La nueva contraseña y su confirmación no coinciden.',
            'zh' => '新密码与确认密码不一致。',
        ],
        'Хранить можно от 3 до 50 версий.' => [
            'en' => 'You can keep between 3 and 50 versions.',
            'es' => 'Puede guardar entre 3 y 50 versiones.',
            'zh' => '可保存 3 到 50 个版本。',
        ],
        'Пароль должен быть не короче 8 символов.' => [
            'en' => 'The password must be at least 8 characters long.',
            'es' => 'La contraseña debe tener al menos 8 caracteres.',
            'zh' => '密码长度至少为 8 个字符。',
        ],
        'Пароль слишком длинный.' => [
            'en' => 'The password is too long.',
            'es' => 'La contraseña es demasiado larga.',
            'zh' => '密码过长。',
        ],
        'Недопустимый путь.' => ['en' => 'Invalid path.', 'es' => 'Ruta no válida.', 'zh' => '路径无效。'],
        'Слишком длинное имя файла или папки.' => [
            'en' => 'The file or folder name is too long.',
            'es' => 'El nombre del archivo o carpeta es demasiado largo.',
            'zh' => '文件或文件夹名称过长。',
        ],
        'Доступ к скрытым файлам запрещён.' => [
            'en' => 'Access to hidden files is denied.',
            'es' => 'Acceso denegado a los archivos ocultos.',
            'zh' => '禁止访问隐藏文件。',
        ],
        'Имя может содержать буквы, цифры, точку, дефис и подчёркивание. Пробелы и спецсимволы не допускаются.' => [
            'en' => 'The name may contain letters, digits, dots, hyphens and underscores. Spaces and special characters are not allowed.',
            'es' => 'El nombre puede contener letras, números, puntos, guiones y guiones bajos. No se permiten espacios ni caracteres especiales.',
            'zh' => '名称只能包含字母、数字、点、连字符和下划线，不允许空格和特殊字符。',
        ],
        'Файл слишком большой для редактирования (лимит {n} МБ).' => [
            'en' => 'The file is too large for editing (limit {n} MB).',
            'es' => 'El archivo es demasiado grande para editarlo (límite {n} MB).',
            'zh' => '文件过大，无法编辑（上限 {n} MB）。',
        ],
        'Файл не является текстом в кодировке UTF-8.' => [
            'en' => 'The file is not UTF-8 text.',
            'es' => 'El archivo no es texto UTF-8.',
            'zh' => '该文件不是 UTF-8 文本。',
        ],
        'Путь к файлу не указан.' => [
            'en' => 'No file path specified.',
            'es' => 'No se especificó la ruta del archivo.',
            'zh' => '未指定文件路径。',
        ],
        'Файл не найден. Возможно, он был перемещён или удалён.' => [
            'en' => 'File not found. It may have been moved or deleted.',
            'es' => 'No se encontró el archivo. Puede que se haya movido o eliminado.',
            'zh' => '未找到文件，可能已被移动或删除。',
        ],
        'Доступ к этому пути запрещён.' => [
            'en' => 'Access to this path is denied.',
            'es' => 'Acceso denegado a esta ruta.',
            'zh' => '禁止访问该路径。',
        ],
        'Укажите имя файла.' => ['en' => 'Specify a file name.', 'es' => 'Indique un nombre de archivo.', 'zh' => '请指定文件名。'],
        'Файл с таким именем уже существует в этой папке.' => [
            'en' => 'A file with this name already exists in this folder.',
            'es' => 'Ya existe un archivo con ese nombre en esta carpeta.',
            'zh' => '此文件夹中已存在同名文件。',
        ],
        'Папка не найдена.' => ['en' => 'Folder not found.', 'es' => 'No se encontró la carpeta.', 'zh' => '未找到文件夹。'],
        'Доступ к этой папке запрещён.' => [
            'en' => 'Access to this folder is denied.',
            'es' => 'Acceso denegado a esta carpeta.',
            'zh' => '禁止访问该文件夹。',
        ],
        'Папка недоступна для записи. Проверьте права на сервере.' => [
            'en' => 'The folder is not writable. Check permissions on the server.',
            'es' => 'La carpeta no tiene permiso de escritura. Compruebe los permisos en el servidor.',
            'zh' => '文件夹不可写，请检查服务器权限。',
        ],
        'Не удалось прочитать содержимое папки.' => [
            'en' => 'Could not read the folder contents.',
            'es' => 'No se pudo leer el contenido de la carpeta.',
            'zh' => '无法读取文件夹内容。',
        ],
        'Файл этого типа нельзя редактировать как текст.' => [
            'en' => 'Files of this type cannot be edited as text.',
            'es' => 'Los archivos de este tipo no se pueden editar como texto.',
            'zh' => '此类型的文件不能作为文本编辑。',
        ],
        'Файл слишком большой для редактирования (лимит 4 МБ).' => [
            'en' => 'The file is too large for editing (4 MB limit).',
            'es' => 'El archivo es demasiado grande para editarlo (límite de 4 MB).',
            'zh' => '文件过大，无法编辑（上限 4 MB）。',
        ],
        'Не удалось прочитать файл.' => [
            'en' => 'Could not read the file.',
            'es' => 'No se pudo leer el archivo.',
            'zh' => '无法读取文件。',
        ],
        'Не удалось прочитать исходный файл.' => [
            'en' => 'Could not read the original file.',
            'es' => 'No se pudo leer el archivo original.',
            'zh' => '无法读取原始文件。',
        ],
        'Создавать файлы с таким расширением нельзя.' => [
            'en' => 'Files with this extension cannot be created.',
            'es' => 'No se pueden crear archivos con esta extensión.',
            'zh' => '不能创建此扩展名的文件。',
        ],
        'В имени папки не используйте точки.' => [
            'en' => 'Do not use dots in folder names.',
            'es' => 'No use puntos en los nombres de carpeta.',
            'zh' => '文件夹名称中不要使用点。',
        ],
        'Папка или файл с таким именем уже существует.' => [
            'en' => 'A folder or file with this name already exists.',
            'es' => 'Ya existe una carpeta o archivo con ese nombre.',
            'zh' => '已存在同名文件夹或文件。',
        ],
        'Не удалось создать папку. Проверьте права доступа.' => [
            'en' => 'Could not create the folder. Check permissions.',
            'es' => 'No se pudo crear la carpeta. Compruebe los permisos.',
            'zh' => '无法创建文件夹，请检查权限。',
        ],
        'Файл с таким именем уже существует.' => [
            'en' => 'A file with this name already exists.',
            'es' => 'Ya existe un archivo con ese nombre.',
            'zh' => '已存在同名文件。',
        ],
        'Не удалось переименовать файл. Проверьте права доступа.' => [
            'en' => 'Could not rename the file. Check permissions.',
            'es' => 'No se pudo renombrar el archivo. Compruebe los permisos.',
            'zh' => '无法重命名文件，请检查权限。',
        ],
        'Служебные файлы нельзя дублировать.' => [
            'en' => 'Service files cannot be duplicated.',
            'es' => 'Los archivos de servicio no se pueden duplicar.',
            'zh' => '不能复制服务文件。',
        ],
        'Файл слишком большой для копирования.' => [
            'en' => 'The file is too large to copy.',
            'es' => 'El archivo es demasiado grande para copiarlo.',
            'zh' => '文件过大，无法复制。',
        ],
        'Не удалось подобрать имя для копии.' => [
            'en' => 'Could not find an available name for the copy.',
            'es' => 'No se pudo encontrar un nombre disponible para la copia.',
            'zh' => '无法为副本找到可用名称。',
        ],
        'Нельзя копировать корневую папку сайта.' => [
            'en' => 'The site root folder cannot be copied.',
            'es' => 'No se puede copiar la carpeta raíz del sitio.',
            'zh' => '不能复制网站根文件夹。',
        ],
        'Не удалось скопировать папку. Проверьте права доступа.' => [
            'en' => 'Could not copy the folder. Check permissions.',
            'es' => 'No se pudo copiar la carpeta. Compruebe los permisos.',
            'zh' => '无法复制文件夹，请检查权限。',
        ],
        'Файл больше 50 МБ нельзя переместить в корзину.' => [
            'en' => 'Files larger than 50 MB cannot be moved to the trash.',
            'es' => 'Los archivos de más de 50 MB no se pueden mover a la papelera.',
            'zh' => '超过 50 MB 的文件无法移入回收站。',
        ],
        'Не удалось прочитать файл перед удалением.' => [
            'en' => 'Could not read the file before deleting it.',
            'es' => 'No se pudo leer el archivo antes de eliminarlo.',
            'zh' => '删除前无法读取文件。',
        ],
        'Не удалось удалить файл. Проверьте права доступа.' => [
            'en' => 'Could not delete the file. Check permissions.',
            'es' => 'No se pudo eliminar el archivo. Compruebe los permisos.',
            'zh' => '无法删除文件，请检查权限。',
        ],
        'На этом месте уже есть файл. Удалите или переименуйте его, затем повторите восстановление.' => [
            'en' => 'A file already exists at this location. Delete or rename it, then try restoring again.',
            'es' => 'Ya existe un archivo en esta ubicación. Elimínelo o cámbiele el nombre e intente restaurar de nuevo.',
            'zh' => '此位置已有文件。请删除或重命名后再恢复。',
        ],
        'Не удалось прочитать текущий файл.' => [
            'en' => 'Could not read the current file.',
            'es' => 'No se pudo leer el archivo actual.',
            'zh' => '无法读取当前文件。',
        ],
        'Файл превышает лимит загрузки на сервере ({n}).' => [
            'en' => 'The file exceeds the server upload limit ({n}).',
            'es' => 'El archivo supera el límite de subida del servidor ({n}).',
            'zh' => '文件超过服务器上传上限（{n}）。',
        ],
        'Файл загрузился не полностью. Повторите попытку.' => [
            'en' => 'The upload was incomplete. Please try again.',
            'es' => 'La carga se completó solo en parte. Inténtelo de nuevo.',
            'zh' => '文件上传不完整，请重试。',
        ],
        'Файл не выбран.' => ['en' => 'No file selected.', 'es' => 'No se seleccionó ningún archivo.', 'zh' => '未选择文件。'],
        'На сервере нет доступа к временной папке для загрузки.' => [
            'en' => 'The server cannot access the temporary upload folder.',
            'es' => 'El servidor no puede acceder a la carpeta temporal de subida.',
            'zh' => '服务器无法访问临时上传文件夹。',
        ],
        'Загрузка остановлена расширением PHP.' => [
            'en' => 'The upload was stopped by a PHP extension.',
            'es' => 'La carga fue detenida por una extensión de PHP.',
            'zh' => '上传被 PHP 扩展终止。',
        ],
        'Не удалось загрузить файл.' => [
            'en' => 'Could not upload the file.',
            'es' => 'No se pudo subir el archivo.',
            'zh' => '无法上传文件。',
        ],
        'Файл не был загружен через форму.' => [
            'en' => 'The file was not uploaded through the form.',
            'es' => 'El archivo no se subió mediante el formulario.',
            'zh' => '文件未通过表单上传。',
        ],
        'Файл больше 30 МБ загружать нельзя.' => [
            'en' => 'Files larger than 30 MB cannot be uploaded.',
            'es' => 'No se pueden subir archivos de más de 30 MB.',
            'zh' => '不能上传超过 30 MB 的文件。',
        ],
        'Загружать можно изображения, шрифты, PDF, аудио, видео и SVG. Для текста используйте создание файла.' => [
            'en' => 'Allowed uploads: images, fonts, PDF, audio, video and SVG. To create text files, use file creation.',
            'es' => 'Se pueden subir imágenes, fuentes, PDF, audio, vídeo y SVG. Para texto, use la creación de archivos.',
            'zh' => '可上传图片、字体、PDF、音频、视频和 SVG。文本文件请使用创建文件功能。',
        ],
        'Не удалось сохранить загруженный файл. Проверьте права на папку.' => [
            'en' => 'Could not save the uploaded file. Check folder permissions.',
            'es' => 'No se pudo guardar el archivo subido. Compruebe los permisos de la carpeta.',
            'zh' => '无法保存上传的文件，请检查文件夹权限。',
        ],
        'Файл больше 60 МБ нельзя скачать через панель.' => [
            'en' => 'Files larger than 60 MB cannot be downloaded through the panel.',
            'es' => 'Los archivos de más de 60 MB no se pueden descargar desde el panel.',
            'zh' => '超过 60 MB 的文件无法通过面板下载。',
        ],
        'Новая страница' => ['en' => 'New page', 'es' => 'Nueva página', 'zh' => '新页面'],
        'Неизвестное действие.' => ['en' => 'Unknown action.', 'es' => 'Acción desconocida.', 'zh' => '未知操作。'],
        'Некорректный формат запроса.' => [
            'en' => 'Invalid request format.',
            'es' => 'Formato de solicitud no válido.',
            'zh' => '请求格式无效。',
        ],
        'Неизвестный тип коллекции.' => [
            'en' => 'Unknown collection type.',
            'es' => 'Tipo de colección desconocido.',
            'zh' => '未知的集合类型。',
        ],
        'Введите строку для поиска.' => [
            'en' => 'Enter a search string.',
            'es' => 'Introduzca una cadena de búsqueda.',
            'zh' => '请输入要查找的内容。',
        ],
        'Слишком длинный шаблон поиска.' => [
            'en' => 'The search pattern is too long.',
            'es' => 'El patrón de búsqueda es demasiado largo.',
            'zh' => '搜索模式过长。',
        ],
        'Некорректное регулярное выражение.' => [
            'en' => 'Invalid regular expression.',
            'es' => 'Expresión regular no válida.',
            'zh' => '正则表达式无效。',
        ],
        'Ошибка выполнения регулярного выражения.' => [
            'en' => 'Regular expression execution error.',
            'es' => 'Error al ejecutar la expresión regular.',
            'zh' => '正则表达式执行出错。',
        ],
        'Выберите хотя бы один тип файлов.' => [
            'en' => 'Select at least one file type.',
            'es' => 'Seleccione al menos un tipo de archivo.',
            'zh' => '请至少选择一种文件类型。',
        ],
        'Не выбраны файлы для замены.' => [
            'en' => 'No files selected for replacement.',
            'es' => 'No se seleccionaron archivos para reemplazar.',
            'zh' => '未选择要替换的文件。',
        ],
        'Слишком много файлов для замены за один раз.' => [
            'en' => 'Too many files selected for one replacement.',
            'es' => 'Demasiados archivos seleccionados para una sola sustitución.',
            'zh' => '一次替换选择的文件过多。',
        ],
        'Нельзя переименовать корневую папку сайта.' => [
            'en' => 'The site root folder cannot be renamed.',
            'es' => 'No se puede cambiar el nombre de la carpeta raíz del sitio.',
            'zh' => '不能重命名网站根文件夹。',
        ],
        'Не удалось переименовать папку. Проверьте права доступа.' => [
            'en' => 'Could not rename the folder. Check permissions.',
            'es' => 'No se pudo renombrar la carpeta. Compruebe los permisos.',
            'zh' => '无法重命名文件夹，请检查权限。',
        ],
        'В целевой папке уже есть файл с таким именем.' => [
            'en' => 'The destination folder already has a file with that name.',
            'es' => 'La carpeta de destino ya tiene un archivo con ese nombre.',
            'zh' => '目标文件夹中已存在同名文件。',
        ],
        'Не удалось переместить файл. Проверьте права доступа.' => [
            'en' => 'Could not move the file. Check permissions.',
            'es' => 'No se pudo mover el archivo. Compruebe los permisos.',
            'zh' => '无法移动文件，请检查权限。',
        ],
        'Нельзя удалить корневую папку сайта.' => [
            'en' => 'The site root folder cannot be deleted.',
            'es' => 'No se puede eliminar la carpeta raíz del sitio.',
            'zh' => '不能删除网站根文件夹。',
        ],
        'Нельзя удалить папку, в которой находится панель.' => [
            'en' => 'You cannot delete a folder that contains the panel.',
            'es' => 'No se puede eliminar una carpeta que contiene el panel.',
            'zh' => '不能删除包含面板的文件夹。',
        ],
        'Не удалось прочитать папку. Проверьте права доступа.' => [
            'en' => 'Could not read the folder. Check permissions.',
            'es' => 'No se pudo leer la carpeta. Compruebe los permisos.',
            'zh' => '无法读取文件夹，请检查权限。',
        ],
        'В папке есть символические ссылки — удалить её через панель нельзя.' => [
            'en' => 'The folder contains symbolic links — it cannot be deleted from the panel.',
            'es' => 'La carpeta contiene enlaces simbólicos; no se puede eliminar desde el panel.',
            'zh' => '文件夹中包含符号链接，无法通过面板删除。',
        ],
        'В папке есть элементы, которые нельзя удалить через панель.' => [
            'en' => 'The folder contains items that cannot be deleted from the panel.',
            'es' => 'La carpeta contiene elementos que no se pueden eliminar desde el panel.',
            'zh' => '文件夹中包含无法通过面板删除的项目。',
        ],
        'В папке слишком много файлов для корзины (лимит {n}).' => [
            'en' => 'There are too many files in the folder for the trash (limit {n}).',
            'es' => 'Hay demasiados archivos en la carpeta para la papelera (límite {n}).',
            'zh' => '文件夹中的文件太多，无法移入回收站（上限 {n}）。',
        ],
        'Папка слишком большая для корзины (лимит {n} МБ).' => [
            'en' => 'The folder is too large for the trash (limit {n} MB).',
            'es' => 'La carpeta es demasiado grande para la papelera (límite {n} MB).',
            'zh' => '文件夹太大，无法移入回收站（上限 {n} MB）。',
        ],
        'Не удалось упаковать папку для корзины.' => [
            'en' => 'Could not pack the folder for the trash.',
            'es' => 'No se pudo empaquetar la carpeta para la papelera.',
            'zh' => '无法将文件夹打包到回收站。',
        ],
        'Не удалось удалить папку полностью. Проверьте права доступа. Копия сохранена в корзине.' => [
            'en' => 'Could not delete the folder completely. Check permissions. A copy is kept in the trash.',
            'es' => 'No se pudo eliminar la carpeta por completo. Compruebe los permisos. Se guardó una copia en la papelera.',
            'zh' => '无法完全删除文件夹，请检查权限。副本已保存在回收站中。',
        ],
        'Путь к папке не указан.' => [
            'en' => 'Folder path is not specified.',
            'es' => 'No se especificó la ruta de la carpeta.',
            'zh' => '未指定文件夹路径。',
        ],
        'На этом месте уже есть файл или папка. Переименуйте или удалите их, затем повторите восстановление.' => [
            'en' => 'A file or folder already exists at this location. Rename or delete it, then try restoring again.',
            'es' => 'Ya existe un archivo o carpeta en esta ubicación. Cámbieles el nombre o elimínelos y vuelva a intentar la restauración.',
            'zh' => '此位置已存在文件或文件夹。请重命名或删除它们，然后重试恢复。',
        ],
        'Повреждённый архив корзины.' => [
            'en' => 'The trash archive is corrupted.',
            'es' => 'El archivo de la papelera está dañado.',
            'zh' => '回收站归档已损坏。',
        ],
        'Не удалось восстановить папку. Проверьте права доступа.' => [
            'en' => 'Could not restore the folder. Check permissions.',
            'es' => 'No se pudo restaurar la carpeta. Compruebe los permisos.',
            'zh' => '无法恢复文件夹，请检查权限。',
        ],
        'Файл .htaccess недоступен для записи. Проверьте права доступа.' => [
            'en' => 'The .htaccess file is not writable. Check permissions.',
            'es' => 'El archivo .htaccess no se puede escribir. Compruebe los permisos.',
            'zh' => '.htaccess 文件不可写，请检查权限。',
        ],
        'Корень сайта недоступен для записи: нельзя создать .htaccess.' => [
            'en' => 'The site root is not writable: cannot create .htaccess.',
            'es' => 'No se puede escribir en la raíz del sitio: no se puede crear .htaccess.',
            'zh' => '网站根目录不可写，无法创建 .htaccess。',
        ],
        'Слишком много редиректов (максимум {n}).' => [
            'en' => 'Too many redirects (maximum {n}).',
            'es' => 'Demasiadas redirecciones (máximo {n}).',
            'zh' => '重定向规则过多（最多 {n} 条）。',
        ],
        'Некорректные данные редиректа.' => [
            'en' => 'Invalid redirect data.',
            'es' => 'Datos de redirección no válidos.',
            'zh' => '重定向数据无效。',
        ],
        'Правило для {from} уже есть.' => [
            'en' => 'A rule for {from} already exists.',
            'es' => 'Ya existe una regla para {from}.',
            'zh' => '{from} 的规则已存在。',
        ],
        'Адрес назначения совпадает с исходным: {from}' => [
            'en' => 'The destination matches the source: {from}',
            'es' => 'El destino coincide con el origen: {from}',
            'zh' => '目标地址与源地址相同：{from}',
        ],
        'Укажите путь, с которого перенаправлять.' => [
            'en' => 'Specify the path to redirect from.',
            'es' => 'Indique la ruta desde la que redirigir.',
            'zh' => '请指定要重定向的路径。',
        ],
        'Путь «откуда» не должен содержать пробелы и управляющие символы.' => [
            'en' => 'The source path must not contain spaces or control characters.',
            'es' => 'La ruta de origen no debe contener espacios ni caracteres de control.',
            'zh' => '源路径不能包含空格或控制字符。',
        ],
        'Путь «откуда» указывается без ?, # и обратных слешей.' => [
            'en' => 'The source path must not contain ?, # or backslashes.',
            'es' => 'La ruta de origen no debe contener ?, # ni barras invertidas.',
            'zh' => '源路径不能包含 ?、# 或反斜杠。',
        ],
        'Нельзя перенаправлять главную страницу сайта целиком.' => [
            'en' => 'The site home page cannot be redirected as a whole.',
            'es' => 'No se puede redirigir la página principal del sitio por completo.',
            'zh' => '不能将网站首页整体重定向。',
        ],
        'Путь не должен содержать «..».' => [
            'en' => 'The path must not contain «..».',
            'es' => 'La ruta no debe contener «..».',
            'zh' => '路径不能包含“..”。',
        ],
        'Слишком длинный путь редиректа.' => [
            'en' => 'The redirect path is too long.',
            'es' => 'La ruta de redirección es demasiado larga.',
            'zh' => '重定向路径过长。',
        ],
        'Укажите адрес, куда перенаправлять.' => [
            'en' => 'Specify the destination address.',
            'es' => 'Indique la dirección de destino.',
            'zh' => '请指定目标地址。',
        ],
        'Адрес назначения содержит недопустимые символы (пробелы, #, кавычки, $ или \\).' => [
            'en' => 'The destination contains invalid characters (spaces, #, quotes, $ or \\).',
            'es' => 'El destino contiene caracteres no válidos (espacios, #, comillas, $ o \\).',
            'zh' => '目标地址包含无效字符（空格、#、引号、$ 或 \\）。',
        ],
        'Адрес назначения должен начинаться с / или http(s)://.' => [
            'en' => 'The destination must start with / or http(s)://.',
            'es' => 'El destino debe comenzar con / o http(s)://.',
            'zh' => '目标地址必须以 / 或 http(s):// 开头。',
        ],
        'Слишком длинный адрес назначения.' => [
            'en' => 'The destination address is too long.',
            'es' => 'La dirección de destino es demasiado larga.',
            'zh' => '目标地址过长。',
        ],
        'Файл .htaccess является символической ссылкой — запись запрещена.' => [
            'en' => 'The .htaccess file is a symbolic link — writing is not allowed.',
            'es' => 'El archivo .htaccess es un enlace simbólico; no se permite escribir.',
            'zh' => '.htaccess 文件是符号链接，禁止写入。',
        ],
        'На месте .htaccess находится папка — запись невозможна.' => [
            'en' => 'A folder exists at the .htaccess location — writing is not possible.',
            'es' => 'Hay una carpeta en la ubicación de .htaccess; no se puede escribir.',
            'zh' => '.htaccess 位置存在文件夹，无法写入。',
        ],
        'Не удалось прочитать .htaccess.' => [
            'en' => 'Could not read .htaccess.',
            'es' => 'No se pudo leer .htaccess.',
            'zh' => '无法读取 .htaccess。',
        ],
        'Не удалось очистить .htaccess. Проверьте права доступа.' => [
            'en' => 'Could not clean up .htaccess. Check permissions.',
            'es' => 'No se pudo limpiar .htaccess. Compruebe los permisos.',
            'zh' => '无法清理 .htaccess，请检查权限。',
        ],
        'Не удалось записать .htaccess. Проверьте права доступа.' => [
            'en' => 'Could not write .htaccess. Check permissions.',
            'es' => 'No se pudo escribir .htaccess. Compruebe los permisos.',
            'zh' => '无法写入 .htaccess，请检查权限。',
        ],
        'Синтаксическая ошибка PHP (строка {line}): {message}' => [
            'en' => 'PHP syntax error (line {line}): {message}',
            'es' => 'Error de sintaxis de PHP (línea {line}): {message}',
            'zh' => 'PHP 语法错误（第 {line} 行）：{message}',
        ],
        'Не удалось проверить синтаксис PHP: {message}' => [
            'en' => 'Could not check PHP syntax: {message}',
            'es' => 'No se pudo comprobar la sintaxis de PHP: {message}',
            'zh' => '无法检查 PHP 语法：{message}',
        ],
        'Ошибка в JSON: {message}' => [
            'en' => 'JSON error: {message}',
            'es' => 'Error de JSON: {message}',
            'zh' => 'JSON 错误：{message}',
        ],
        'XML-файл пуст.' => [
            'en' => 'The XML file is empty.',
            'es' => 'El archivo XML está vacío.',
            'zh' => 'XML 文件为空。',
        ],
        'Ошибка в XML (строка {line}): {message}' => [
            'en' => 'XML error (line {line}): {message}',
            'es' => 'Error de XML (línea {line}): {message}',
            'zh' => 'XML 错误（第 {line} 行）：{message}',
        ],
        'Некорректный XML-файл.' => [
            'en' => 'Invalid XML file.',
            'es' => 'Archivo XML no válido.',
            'zh' => 'XML 文件无效。',
        ],
        'Файл был изменён на сервере после открытия. Загрузите новую версию или перезапишите файл.' => [
            'en' => 'The file was changed on the server after it was opened. Load the new version or overwrite the file.',
            'es' => 'El archivo se modificó en el servidor después de abrirlo. Cargue la nueva versión o sobrescriba el archivo.',
            'zh' => '文件在打开后已在服务器上被修改。请加载新版本或覆盖文件。',
        ],
        'Файл {path} изменился или недоступен. Повторите поиск перед заменой.' => [
            'en' => 'The file {path} changed or is unavailable. Search again before replacing.',
            'es' => 'El archivo {path} cambió o no está disponible. Repita la búsqueda antes de reemplazar.',
            'zh' => '文件 {path} 已更改或不可用。请重新搜索后再替换。',
        ],
        'Файлы изменились или недоступны. Повторите поиск перед заменой.' => [
            'en' => 'Some files changed or are unavailable. Search again before replacing.',
            'es' => 'Algunos archivos cambiaron o no están disponibles. Repita la búsqueda antes de reemplazar.',
            'zh' => '部分文件已更改或不可用。请重新搜索后再替换。',
        ],
        'Ошибки синтаксиса в файлах: {n}. Ничего не записано.' => [
            'en' => 'Syntax errors in files: {n}. Nothing was written.',
            'es' => 'Errores de sintaxis en los archivos: {n}. No se escribió nada.',
            'zh' => '文件中有 {n} 个语法错误。未写入任何内容。',
        ],
        'Не удалось прочитать config.php: {message}' => [
            'en' => 'Could not read config.php: {message}',
            'es' => 'No se pudo leer config.php: {message}',
            'zh' => '无法读取 config.php：{message}',
        ],
        'config.php не найден.' => [
            'en' => 'config.php not found.',
            'es' => 'config.php no encontrado.',
            'zh' => '未找到 config.php。',
        ],
        'Не удалось прочитать config.php.' => [
            'en' => 'Could not read config.php.',
            'es' => 'No se pudo leer config.php.',
            'zh' => '无法读取 config.php。',
        ],
        'Не удалось обновить поле {field} в config.php.' => [
            'en' => 'Could not update field {field} in config.php.',
            'es' => 'No se pudo actualizar el campo {field} en config.php.',
            'zh' => '无法更新 config.php 中的字段 {field}。',
        ],
        'Не удалось прочитать {file}: {message}' => [
            'en' => 'Could not read {file}: {message}',
            'es' => 'No se pudo leer {file}: {message}',
            'zh' => '无法读取 {file}：{message}',
        ],
        'Не удалось прочитать {file}.' => [
            'en' => 'Could not read {file}.',
            'es' => 'No se pudo leer {file}.',
            'zh' => '无法读取 {file}。',
        ],
        'Не удалось обновить поле {field} в {file}.' => [
            'en' => 'Could not update field {field} in {file}.',
            'es' => 'No se pudo actualizar el campo {field} en {file}.',
            'zh' => '无法更新 {file} 中的字段 {field}。',
        ],
        'Укажите путь к файлу данных.' => [
            'en' => 'Specify the path to the data file.',
            'es' => 'Indique la ruta al archivo de datos.',
            'zh' => '请指定数据文件的路径。',
        ],
        'Файл данных должен быть PHP-файлом.' => [
            'en' => 'The data file must be a PHP file.',
            'es' => 'El archivo de datos debe ser un archivo PHP.',
            'zh' => '数据文件必须是 PHP 文件。',
        ],
        'Файл данных должен возвращать массив.' => [
            'en' => 'The data file must return an array.',
            'es' => 'El archivo de datos debe devolver un array.',
            'zh' => '数据文件必须返回数组。',
        ],
        'Файл {path} не найден.' => [
            'en' => 'File {path} not found.',
            'es' => 'Archivo {path} no encontrado.',
            'zh' => '未找到文件 {path}。',
        ],
        'Поле «{field}» заполнено неверно.' => [
            'en' => 'Field "{field}" is invalid.',
            'es' => 'El campo «{field}» no es válido.',
            'zh' => '字段“{field}”填写有误。',
        ],
        'Поле «{field}» содержит недопустимые символы.' => [
            'en' => 'Field "{field}" contains invalid characters.',
            'es' => 'El campo «{field}» contiene caracteres no válidos.',
            'zh' => '字段“{field}”包含无效字符。',
        ],
        'Поле «{field}» не должно быть пустым.' => [
            'en' => 'Field "{field}" must not be empty.',
            'es' => 'El campo «{field}» no debe estar vacío.',
            'zh' => '字段“{field}”不能为空。',
        ],
        'Поле «{field}»: укажите корректный email.' => [
            'en' => 'Field "{field}": enter a valid email.',
            'es' => 'Campo «{field}»: indique un email válido.',
            'zh' => '字段“{field}”：请输入有效的邮箱。',
        ],
        'Поле «{field}»: укажите хотя бы один email.' => [
            'en' => 'Field "{field}": enter at least one email.',
            'es' => 'Campo «{field}»: indique al menos un email.',
            'zh' => '字段“{field}”：请至少填写一个邮箱。',
        ],
        'Поле «{field}»: укажите корректный URL (http:// или https://).' => [
            'en' => 'Field "{field}": enter a valid URL (http:// or https://).',
            'es' => 'Campo «{field}»: indique una URL válida (http:// o https://).',
            'zh' => '字段“{field}”：请输入有效的 URL（http:// 或 https://）。',
        ],
        'Поле «{field}»: укажите корректный номер телефона.' => [
            'en' => 'Field "{field}": enter a valid phone number.',
            'es' => 'Campo «{field}»: indique un número de teléfono válido.',
            'zh' => '字段“{field}”：请输入有效的电话号码。',
        ],
        'Поле «{field}»: допустимы только цифры.' => [
            'en' => 'Field "{field}": digits only.',
            'es' => 'Campo «{field}»: solo dígitos.',
            'zh' => '字段“{field}”：只能填写数字。',
        ],
        'Поле «{field}»: укажите целое число.' => [
            'en' => 'Field "{field}": enter a whole number.',
            'es' => 'Campo «{field}»: indique un número entero.',
            'zh' => '字段“{field}”：请输入整数。',
        ],
        'Поле «{field}»: минимальное значение — {min}.' => [
            'en' => 'Field "{field}": minimum value is {min}.',
            'es' => 'Campo «{field}»: el valor mínimo es {min}.',
            'zh' => '字段“{field}”：最小值为 {min}。',
        ],
        'Нельзя переместить корневую папку сайта.' => [
            'en' => 'The site root folder cannot be moved.',
            'es' => 'No se puede mover la carpeta raíz del sitio.',
            'zh' => '不能移动网站根目录。',
        ],
        'Нельзя переместить папку внутрь самой себя.' => [
            'en' => 'A folder cannot be moved into itself.',
            'es' => 'No se puede mover una carpeta dentro de sí misma.',
            'zh' => '不能将文件夹移动到自身内部。',
        ],
        'В целевой папке уже есть папка или файл с таким именем.' => [
            'en' => 'The destination folder already has a folder or file with this name.',
            'es' => 'La carpeta de destino ya contiene una carpeta o archivo con ese nombre.',
            'zh' => '目标文件夹中已存在同名文件夹或文件。',
        ],
        'Не удалось переместить папку. Проверьте права доступа.' => [
            'en' => 'Could not move the folder. Check permissions.',
            'es' => 'No se pudo mover la carpeta. Compruebe los permisos.',
            'zh' => '无法移动文件夹，请检查权限。',
        ],
        'Файл или папка не найдены.' => [
            'en' => 'File or folder not found.',
            'es' => 'Archivo o carpeta no encontrados.',
            'zh' => '未找到文件或文件夹。',
        ],
        'Не выбрано ни одного файла или папки.' => [
            'en' => 'No files or folders selected.',
            'es' => 'No se seleccionó ningún archivo o carpeta.',
            'zh' => '未选择任何文件或文件夹。',
        ],
        'Нельзя скачать корневую папку сайта архивом.' => [
            'en' => 'The site root folder cannot be downloaded as an archive.',
            'es' => 'La carpeta raíz del sitio no se puede descargar como archivo.',
            'zh' => '不能将网站根目录打包下载。',
        ],
        'Нельзя скачать папку панели управления.' => [
            'en' => 'The panel folder cannot be downloaded.',
            'es' => 'No se puede descargar la carpeta del panel.',
            'zh' => '不能下载面板文件夹。',
        ],
        'Расширение PHP ZipArchive недоступно на сервере.' => [
            'en' => 'The PHP ZipArchive extension is not available on the server.',
            'es' => 'La extensión PHP ZipArchive no está disponible en el servidor.',
            'zh' => '服务器上未启用 PHP ZipArchive 扩展。',
        ],
        'Не удалось прочитать папку.' => [
            'en' => 'Could not read the folder.',
            'es' => 'No se pudo leer la carpeta.',
            'zh' => '无法读取文件夹。',
        ],
        'В папке слишком много файлов для архива (лимит {n}).' => [
            'en' => 'The folder has too many files for an archive (limit {n}).',
            'es' => 'La carpeta tiene demasiados archivos para un archivo ZIP (límite {n}).',
            'zh' => '文件夹中文件过多，无法打包（限制 {n}）。',
        ],
        'Папка слишком большая для архива (лимит {n} МБ).' => [
            'en' => 'The folder is too large for an archive (limit {n} MB).',
            'es' => 'La carpeta es demasiado grande para un archivo ZIP (límite {n} MB).',
            'zh' => '文件夹过大，无法打包（限制 {n} MB）。',
        ],
        'Не удалось создать временный файл для архива.' => [
            'en' => 'Could not create a temporary file for the archive.',
            'es' => 'No se pudo crear un archivo temporal para el ZIP.',
            'zh' => '无法创建归档临时文件。',
        ],
        'Не удалось создать ZIP-архив.' => [
            'en' => 'Could not create the ZIP archive.',
            'es' => 'No se pudo crear el archivo ZIP.',
            'zh' => '无法创建 ZIP 压缩包。',
        ],
        'Не удалось записать ZIP-архив.' => [
            'en' => 'Could not write the ZIP archive.',
            'es' => 'No se pudo escribir el archivo ZIP.',
            'zh' => '无法写入 ZIP 压缩包。',
        ],
        'Слишком большой запрос.' => [
            'en' => 'The request is too large.',
            'es' => 'La solicitud es demasiado grande.',
            'zh' => '请求过大。',
        ],
        'Текущая операция уже выполняется. Дождитесь её завершения.' => [
            'en' => 'Another operation is already running. Wait for it to finish.',
            'es' => 'Ya hay otra operación en curso. Espere a que termine.',
            'zh' => '另一项操作正在进行，请等待完成。',
        ],
        'Выберите хотя бы один новый общий блок.' => [
            'en' => 'Select at least one new shared block.',
            'es' => 'Seleccione al menos un bloque compartido nuevo.',
            'zh' => '请至少选择一个新的共享区块。',
        ],
        'Блок не найден.' => [
            'en' => 'Block not found.',
            'es' => 'Bloque no encontrado.',
            'zh' => '未找到区块。',
        ],
        'Слишком большой шаблон блока.' => [
            'en' => 'The block template is too large.',
            'es' => 'La plantilla del bloque es demasiado grande.',
            'zh' => '区块模板过大。',
        ],
        'Шаблон блока не должен быть пустым.' => [
            'en' => 'The block template cannot be empty.',
            'es' => 'La plantilla del bloque no puede estar vacía.',
            'zh' => '区块模板不能为空。',
        ],
    ];

    public static function init(string $code): void
    {
        self::$lang = in_array($code, self::LANGS, true) ? $code : 'en';
    }

    public static function current(): string
    {
        return self::$lang;
    }

    public static function detect(): string
    {
        $fromHeader = (string) ($_SERVER['HTTP_X_SLC_LANG'] ?? '');
        if (in_array($fromHeader, self::LANGS, true)) {
            return $fromHeader;
        }
        $fromCookie = (string) ($_COOKIE['slc_lang'] ?? '');
        if (in_array($fromCookie, self::LANGS, true)) {
            return $fromCookie;
        }
        $fromQuery = (string) ($_GET['lang'] ?? '');
        if (in_array($fromQuery, self::LANGS, true)) {
            return $fromQuery;
        }
        return 'en';
    }

    public static function t(string $ru, array $vars = []): string
    {
        $out = $ru;
        if (self::$lang !== 'ru' && isset(self::TABLE[$ru][self::$lang])) {
            $out = self::TABLE[$ru][self::$lang];
        }
        if ($vars) {
            foreach ($vars as $k => $v) {
                $out = str_replace('{' . $k . '}', (string) $v, $out);
            }
        }
        return $out;
    }
}
