# -*- coding: utf-8 -*-
"""
TRIGLAV — auto-apply патчей.
Читает буфер обмена, находит блоки ===FILE=== / ===PATCH===,
показывает предпросмотр и применяет после подтверждения.
Паузы в начале и в конце делает apply.bat.
"""

import sys
import re
import shutil
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).parent.resolve()
BACKUP_DIR = ROOT / ".backup"

FILE_BLOCK = re.compile(
    r'===FILE:\s*(.+?)\s*===\s*\n(.*?)\n===ENDFILE===',
    re.DOTALL
)
PATCH_BLOCK = re.compile(
    r'===PATCH:\s*(.+?)\s*===\s*\n(.*?)\n===ENDPATCH===',
    re.DOTALL
)
PATCH_SPLIT = re.compile(
    r'\s*FIND:\s*\n(.*?)\n\s*===\s*\nREPLACE:\s*\n(.*?)\s*$',
    re.DOTALL
)


def line():
    print("-" * 60)


def ok(text):
    print("  [ OK ]  " + text)


def err(text):
    print("  [ !! ]  " + text)


def info(text):
    print("          " + text)


def warn(text):
    print("  [ ?? ]  " + text)


def get_clipboard():
    try:
        import tkinter as tk
    except Exception:
        return None, "tkinter не найден в Python"
    try:
        root = tk.Tk()
        root.withdraw()
        try:
            text = root.clipboard_get()
        except Exception:
            text = ""
        root.destroy()
        return text, None
    except Exception as e:
        return None, str(e)


def backup(path):
    if not path.exists():
        return
    ts = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    try:
        rel = path.relative_to(ROOT)
    except ValueError:
        rel = Path(path.name)
    dst = BACKUP_DIR / ts / rel
    try:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dst)
    except Exception:
        pass


def safe_path(rel):
    path = (ROOT / rel).resolve()
    if not str(path).startswith(str(ROOT)):
        return None, "путь вне проекта (защита)"
    return path, None


def write_file(rel, content):
    path, e = safe_path(rel)
    if e:
        return False, e

    existed = path.exists()
    path.parent.mkdir(parents=True, exist_ok=True)
    backup(path)

    if not content.endswith("\n"):
        content += "\n"

    try:
        path.write_text(content, encoding="utf-8")
    except PermissionError:
        return False, "файл занят другим приложением (закрой VS Code?)"
    except Exception as e:
        return False, str(e)

    size = len(content.encode("utf-8"))
    action = "заменён" if existed else "создан"
    return True, f"{action} полностью ({size} байт)"


def apply_patch(rel, body):
    path, e = safe_path(rel)
    if e:
        return False, e
    if not path.exists():
        return False, "файл не найден (нужен ===FILE=== вместо ===PATCH===)"

    m = PATCH_SPLIT.search(body)
    if not m:
        return False, "неверный формат: нет FIND: / === / REPLACE:"

    find_text = m.group(1)
    replace_text = m.group(2)

    try:
        content = path.read_text(encoding="utf-8")
    except Exception as e:
        return False, f"не прочитать файл: {e}"

    count = content.count(find_text)

    if count == 0:
        return False, "FIND не найден — возможно, у тебя другая версия файла"
    if count > 1:
        return False, f"FIND найден {count} раз — неоднозначно, отменяю"

    size_before = len(content.encode("utf-8"))
    new_content = content.replace(find_text, replace_text, 1)
    size_after = len(new_content.encode("utf-8"))
    diff = size_after - size_before

    backup(path)

    try:
        path.write_text(new_content, encoding="utf-8")
    except PermissionError:
        return False, "файл занят другим приложением (закрой VS Code?)"
    except Exception as e:
        return False, str(e)

    sign = "+" if diff >= 0 else ""
    return True, f"патч применён  ({sign}{diff} байт)"


def read_answer(prompt="  Применить?  [Enter / Y] = да     [N] = отмена\n\n  > "):
    try:
        return input(prompt).strip().lower()
    except (EOFError, KeyboardInterrupt):
        return "n"


def main():
    print()
    line()
    print("  TRIGLAV  ·  auto-apply патчей")
    line()
    print()

    if not (ROOT / "index.html").exists():
        err("В этой папке нет index.html.")
        info("Положи apply.py и apply.bat в корень проекта.")
        print()
        line()
        return 1

    print("  [1/4]  Читаю буфер обмена...")
    text, e = get_clipboard()
    if e:
        err("Не удалось прочитать буфер: " + e)
        info("Проверь, что в Python есть tkinter (обычно есть).")
        print()
        line()
        return 1

    if not text or not text.strip():
        err("Буфер обмена пуст.")
        info("Вернись в чат, скопируй патч, потом запусти apply.bat снова.")
        print()
        line()
        return 1

    ok(f"прочитано {len(text)} символов")

    print()
    print("  [2/4]  Ищу патчи в тексте...")

    files = [(m.group(1).strip(), m.group(2)) for m in FILE_BLOCK.finditer(text)]
    patches = [(m.group(1).strip(), m.group(2)) for m in PATCH_BLOCK.finditer(text)]

    if not files and not patches:
        err("В буфере нет ни одного патча.")
        info("Скопируй сообщение с патчем целиком, вместе с маркерами")
        info("===FILE: ... ===  или  ===PATCH: ... ===")
        print()
        line()
        return 1

    ok(f"найдено:  файлов = {len(files)}   патчей = {len(patches)}")

    print()
    print("  [3/4]  Готовлю предпросмотр...")
    print()

    line()
    print("  ПРЕДПРОСМОТР ИЗМЕНЕНИЙ")
    line()
    print()

    if files:
        print(f"  Файлы целиком ({len(files)}):")
        for rel, content in files:
            path, _ = safe_path(rel)
            existed = path and path.exists()
            action = "заменить" if existed else "создать"
            size = len(content.encode("utf-8"))
            print(f"    ·  {rel}")
            print(f"         {action}  ·  {size} байт")
        print()

    if patches:
        print(f"  Точечные замены ({len(patches)}):")
        for rel, _ in patches:
            path, _ = safe_path(rel)
            existed = path and path.exists()
            mark = "" if existed else "   (ВНИМАНИЕ: файла нет)"
            print(f"    ·  {rel}{mark}")
        print()

    line()

    answer = read_answer()

    if answer in ("n", "no", "нет", "н"):
        print()
        warn("Отменено. Ничего не изменено.")
        print()
        line()
        return 0

    print()
    print("  [4/4]  Применяю изменения...")
    print()

    errors = 0

    for rel, content in files:
        success, res = write_file(rel, content)
        if success:
            ok(f"{rel}")
            info(res)
        else:
            err(f"{rel}")
            info(res)
            errors += 1

    for rel, body in patches:
        success, res = apply_patch(rel, body)
        if success:
            ok(f"PATCH  {rel}")
            info(res)
        else:
            err(f"PATCH  {rel}")
            info(res)
            errors += 1

    print()
    line()

    if errors == 0:
        print("  ГОТОВО.  Все изменения применены.")
        print()
        print("  Дальше:")
        print("    1)  Открой игру в браузере (start.bat).")
        print("    2)  Нажми Ctrl+Shift+R — сброс кэша.")
        print()
        print(f"  Резервные копии:  {BACKUP_DIR.name}/")
    else:
        print(f"  ОШИБОК: {errors}.  Остальное применено.")
        print()
        print("  Что делать:")
        print("    ·  'FIND не найден' — напиши мне, поправлю патч.")
        print("    ·  'файл занят'    — закрой VS Code и запусти снова.")
        print()
        print(f"  Резервные копии:  {BACKUP_DIR.name}/")

    line()
    return 0 if errors == 0 else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\n  Прервано пользователем.")
        sys.exit(1)
    except Exception as ex:
        print()
        line()
        print("  [ !! ]  Непредвиденная ошибка:")
        print("          " + str(ex))
        line()
        sys.exit(1)