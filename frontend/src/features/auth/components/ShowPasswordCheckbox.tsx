import { ShowPassword } from "@/features/auth/schemas/showPassword.schema";

export default function ShowPasswordCheckbox({
  showPassword,
  setShowPassword,
}: ShowPassword) {
  return (
    <div className="flex items-center gap-2.5">
      <input
        type="checkbox"
        id="checkbox"
        onChange={() => setShowPassword(!showPassword)}
        className="size-4 cursor-pointer rounded accent-[#6a4dff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a4dff]"
      />
      <label
        htmlFor="checkbox"
        className="cursor-pointer select-none text-sm secondary-text-color transition hover:text-[#6a4dff]"
      >
        Show password
      </label>
    </div>
  );
}
