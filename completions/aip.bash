# Bash completion for aip (AI Engineering Platform CLI)
# Cài: source completions/aip.bash  (xem SHELL_SETUP.md)

_aip_completions() {
  local cur prev
  cur="${COMP_WORDS[COMP_CWORD]}"
  prev="${COMP_WORDS[COMP_CWORD-1]}"

  local commands="install uninstall build check list update stats statusline mode permissions help"
  local providers="all claude cursor codex antigravity"
  local plugins="all backend frontend data engineering ops"

  case "$prev" in
    --provider|--target)
      COMPREPLY=($(compgen -W "$providers" -- "$cur")); return ;;
    --plugin)
      COMPREPLY=($(compgen -W "$plugins" -- "$cur")); return ;;
    --scope)
      # Thư mục của scope trong file global (aip mode, aip permissions env), không phải project|global.
      compopt -o filenames 2>/dev/null
      COMPREPLY=($(compgen -d -- "$cur")); return ;;
  esac

  if [ "$COMP_CWORD" -eq 1 ]; then
    COMPREPLY=($(compgen -W "$commands" -- "$cur")); return
  fi

  case "${COMP_WORDS[1]}" in
    mode)
      if [ "$COMP_CWORD" -eq 2 ]; then
        COMPREPLY=($(compgen -W "guarded confined open unset status scopes help" -- "$cur")); return
      fi
      COMPREPLY=($(compgen -W "--scope --dry-run --yes" -- "$cur")); return ;;
    permissions)
      if [ "$COMP_CWORD" -eq 2 ]; then
        COMPREPLY=($(compgen -W "sync status env help" -- "$cur")); return
      fi
      if [ "${COMP_WORDS[2]}" = "env" ]; then
        if [ "$COMP_CWORD" -eq 3 ]; then
          COMPREPLY=($(compgen -W "on off" -- "$cur")); return
        fi
        COMPREPLY=($(compgen -W "--scope --dry-run --yes" -- "$cur")); return
      fi
      COMPREPLY=($(compgen -W "--dry-run" -- "$cur")); return ;;
  esac

  COMPREPLY=($(compgen -W "--provider --plugin --global -g --yes -y --help" -- "$cur"))
}

complete -F _aip_completions aip
complete -F _aip_completions ai-engineering-platform
