import type { ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import type { ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createStore,
	createUniqueId,
	merge,
	omit,
	onCleanup,
	snapshot,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	FILE_FIELD_INTL_TRANSLATIONS,
	type FileFieldIntlTranslations,
} from "./file-field.intl.ts";
import {
	FileFieldContext,
	type FileFieldContextValue,
	type UploadFile,
} from "./file-field-context.tsx";
import type { Accept, Details, FileError, FileRejection } from "./types.ts";
import { getFiles, parseAcceptedTypes } from "./util.ts";

export interface FileFieldRootOptions {
	/** The localized strings of the component. */
	translations?: FileFieldIntlTranslations;

	multiple?: boolean;
	accept?: Accept;
	maxFiles?: number;
	allowDragAndDrop?: boolean;
	maxFileSize?: number;
	minFileSize?: number;
	onFileAccept?: (files: File[]) => void;
	onFileReject?: (files: FileRejection[]) => void;
	onFileChange?: (details: Details) => void;
	validate?: (file: File) => FileError[] | null;

	id?: string;

	/**
	 * The name of the select.
	 * Submitted with its owning form as part of a name/value pair.
	 */
	name?: string;

	/** Whether the select should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must select an item before the owning form can be submitted. */
	required?: boolean;

	/** Whether the select is disabled. */
	disabled?: boolean;

	/** Whether the select is read only. */
	readOnly?: boolean;
}

/** The root options that are not form control props, so they stay off the DOM. */
const FILE_FIELD_ROOT_OPTION_NAMES = [
	"translations",
	"multiple",
	"accept",
	"maxFiles",
	"allowDragAndDrop",
	"maxFileSize",
	"minFileSize",
	"onFileAccept",
	"onFileReject",
	"onFileChange",
	"validate",
] as const satisfies readonly (keyof FileFieldRootOptions)[];

// Fails to compile when FileFieldRootOptions gains an option that neither list omits,
// which would otherwise be spread onto the root element.
type AssertNever<T extends never> = T;
type _FileFieldRootOptionsAllOmitted = AssertNever<
	Exclude<
		keyof FileFieldRootOptions,
		| (typeof FORM_CONTROL_PROP_NAMES)[number]
		| (typeof FILE_FIELD_ROOT_OPTION_NAMES)[number]
	>
>;

export interface FileFieldRootCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
}

export interface FileFieldRootRenderProps
	extends FileFieldRootCommonProps,
		FormControlDataSet {
	role: "group";
}

export type FileFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FileFieldRootOptions & Partial<FileFieldRootCommonProps<ElementOf<T>>>;

export function FileField<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FileFieldRootProps<T>>,
) {
	const defaultId = `FileField-${createUniqueId()}`;

	const [fileInputRef, setFileInputRef] = createSignal<HTMLInputElement>();
	const [dropzoneRef, setDropzoneRef] = createSignal<HTMLElement>();

	const toUploadFile = (file: File): UploadFile => ({
		source: URL.createObjectURL(file),
		name: file.name,
		size: file.size,
		file,
	});

	const [acceptedFilesState, setAcceptedFilesState] = createStore<UploadFile[]>(
		[],
	);
	const [rejectedFilesState, setRejectedFilesState] = createStore<
		FileRejection[]
	>([]);

	const mergedProps = merge(
		{
			id: defaultId,
			allowDragAndDrop: true,
			disabled: false,
			multiple: false,
			maxFiles: 1,
			maxFileSize: Number.POSITIVE_INFINITY,
			minFileSize: 0,
			validate: undefined,
			translations: FILE_FIELD_INTL_TRANSLATIONS,
		},
		props as FileFieldRootProps,
	);

	const processFiles = (files: File[]) => {
		const maxFiles = mergedProps.maxFiles ?? 1;
		const { acceptedFiles, rejectedFiles } = getFiles(
			files,
			parseAcceptedTypes(mergedProps.accept),
			mergedProps.multiple ?? false,
			// Files already in a multiple field count toward the limit,
			// while a single file field replaces its file.
			mergedProps.multiple ? maxFiles - acceptedFilesState.length : maxFiles,
			mergedProps.minFileSize,
			mergedProps.maxFileSize,
			mergedProps.validate,
		);

		const uploadAcceptedFiles = acceptedFiles.map(toUploadFile);
		const listedFiles = snapshot(acceptedFilesState).map((f) => f.file);

		if (mergedProps.multiple) {
			setInputFiles([...listedFiles, ...acceptedFiles]);
			setAcceptedFilesState((prevAcceptedFiles) => [
				...prevAcceptedFiles,
				...uploadAcceptedFiles,
			]);
			setRejectedFilesState(() => rejectedFiles);
		} else {
			setInputFiles(acceptedFiles.length === 1 ? acceptedFiles : listedFiles);
			if (acceptedFiles.length > 0 && acceptedFiles.length === 1) {
				for (const prevFile of snapshot(acceptedFilesState)) {
					URL.revokeObjectURL(prevFile.source);
				}
				setAcceptedFilesState(() => [uploadAcceptedFiles[0]]);
				setRejectedFilesState(() => rejectedFiles);
			} else if (rejectedFiles.length > 0 && rejectedFiles.length === 1) {
				setRejectedFilesState(() => rejectedFiles);
			}
		}

		// trigger on file accept
		mergedProps.onFileAccept?.(acceptedFiles);

		// trigger on file reject
		if (rejectedFiles.length > 0) {
			mergedProps.onFileReject?.(rejectedFiles);
		}

		// trigger on change
		mergedProps.onFileChange?.({ acceptedFiles, rejectedFiles });
	};

	// The input submits the files it holds, and fires no change event when they are picked again.
	// Left alone it holds the last pick, so also rejected or deleted files, but no dropped ones.
	const setInputFiles = (files: File[]) => {
		const input = fileInputRef();
		if (!input) {
			return;
		}

		try {
			const dataTransfer = new DataTransfer();
			for (const file of files) {
				dataTransfer.items.add(file);
			}
			input.files = dataTransfer.files;
		} catch {
			if (Array.from(input.files ?? []).some((f) => !files.includes(f))) {
				input.value = "";
			}
		}
	};

	const removeFile = (file: UploadFile) => {
		URL.revokeObjectURL(file.source);
		// Compute the remaining files once: a store write isn't visible to reads
		// (including snapshot) until the next flush, so reading the store back
		// here would still include the deleted file.
		const remainingFiles = snapshot(acceptedFilesState).filter(
			(f) => f.source !== file.source,
		);
		const remainingAcceptedFiles = remainingFiles.map((f) => f.file);
		setAcceptedFilesState(() => remainingFiles);
		setInputFiles(remainingAcceptedFiles);
		// trigger on change
		mergedProps.onFileChange?.({
			acceptedFiles: remainingAcceptedFiles,
			rejectedFiles: [],
		});
	};

	// The browser empties the input itself.
	createFormResetListener(fileInputRef, () => {
		const listedFiles = snapshot(acceptedFilesState);
		for (const file of listedFiles) {
			URL.revokeObjectURL(file.source);
		}
		setAcceptedFilesState(() => []);
		setRejectedFilesState(() => []);
		if (listedFiles.length > 0) {
			mergedProps.onFileChange?.({ acceptedFiles: [], rejectedFiles: [] });
		}
	});

	onCleanup(() => {
		for (const file of untrack(() => snapshot(acceptedFilesState))) {
			URL.revokeObjectURL(file.source);
		}
	});

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const others = omit(
		mergedProps,
		...FORM_CONTROL_PROP_NAMES,
		...FILE_FIELD_ROOT_OPTION_NAMES,
	);

	const { formControlContext } = createFormControl(mergedProps);

	const context: FileFieldContextValue = {
		inputId: () => `${id()}-input`,
		fileInputRef,
		setFileInputRef,
		dropzoneRef,
		setDropzoneRef,
		disabled: () => formControlContext.isDisabled(),
		multiple: () => mergedProps.multiple,
		accept: () => parseAcceptedTypes(mergedProps.accept),
		allowDragAndDrop: () => mergedProps.allowDragAndDrop,
		processFiles,
		acceptedFiles: acceptedFilesState,
		rejectedFiles: rejectedFilesState,
		removeFile,
		translations: () => mergedProps.translations,
	};

	return (
		<FormControlContext value={formControlContext}>
			<FileFieldContext value={context}>
				<Polymorphic<FileFieldRootRenderProps>
					as="div"
					role="group"
					id={id()}
					{...formControlContext.dataset()}
					{...others}
				/>
			</FileFieldContext>
		</FormControlContext>
	);
}
