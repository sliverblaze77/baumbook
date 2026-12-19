import { useEffect, useState } from "react";
import { supabaseClient } from "../../auth/supabase-client";
import { useAuthStore } from "../../auth/auth-store";

/** null: wird noch geprüft. Die Datenbank entscheidet über die Rolle (Tabelle user_role). */
export function useIstModeration(): boolean | null {
	const isLoggedIn = useAuthStore((s) => s.isLoggedIn());
	const [ist, setIst] = useState<boolean | null>(null);

	useEffect(() => {
		if (!isLoggedIn) {
			setIst(false);
			return undefined;
		}
		let aktuell = true;
		setIst(null);
		supabaseClient.rpc("ist_moderation").then(({ data, error }) => {
			if (aktuell) {
				setIst(!error && data === true);
			}
		});
		return () => {
			aktuell = false;
		};
	}, [isLoggedIn]);

	return ist;
}
