interface SearchFormProps {
  action?: string;
  defaultValue?: string;
  disabled?: boolean;
}

export function SearchForm({
  action = "/search",
  defaultValue = "",
  disabled = false,
}: SearchFormProps) {
  return (
    <form action={action} className="search-form">
      <label className="sr-only" htmlFor="search-query">
        搜索 YouTube
      </label>
      <input
        id="search-query"
        name="q"
        type="search"
        defaultValue={defaultValue}
        disabled={disabled}
        placeholder={
          disabled ? "家长已关闭输入搜索" : "搜索 YouTube"
        }
        autoComplete="off"
      />
      <button disabled={disabled} type="submit">
        搜索
      </button>
    </form>
  );
}
