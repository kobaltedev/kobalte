import { useNavigate } from "@solidjs/router";
import { onSettled } from "solid-js";

const target = "./2-0-x";

export default function Redirect() {
	const navigate = useNavigate();
	onSettled(
		() => navigate(target, { replace: true }),
	);
	return null;
}
