# Fine-Tuning Qwen2.5-Coder-1.5B with QLoRA and Exporting to 4-Bit ONNX

## Project Goal

Fine-tune `Qwen/Qwen2.5-Coder-1.5B-Instruct` using QLoRA to classify algorithms based on:

- Tree-sitter AST signals
- Raw source code
- Algorithm paradigms
- Time complexity
- Space complexity
- Structural explanations

The final model will be optimized for browser-based inference inside a Chrome extension, with an approximately 8 GB system RAM budget.

**Training pipeline:**

```text
Algorithm Dataset
       |
       v
AST Signal Extraction
       |
       v
Dataset Formatting (JSONL)
       |
       v
Qwen2.5-Coder-1.5B
       |
       v
QLoRA Fine-Tuning (4-bit)
       |
       v
LoRA Adapter
       |
       v
Merge Adapter into FP16 Base Model
       |
       v
Export to ONNX
       |
       v
INT4 Quantization
       |
       v
Browser Deployment
       |
       v
Chrome Extension + Transformers.js
```

---

# Step 1: Prepare the Training Dataset

Create a file named:

```text
train.jsonl
```

The dataset must contain the same AST signals that your Chrome extension extracts using Tree-sitter.

Each example should contain:

- `instruction`: What the model should do.
- `input`: AST signals and source code.
- `output`: The expected JSON classification.

## Example training record

Each JSON object must occupy exactly one line in the JSONL file.

```json
{"instruction":"You are an expert algorithm classification model. Analyze the provided source code together with its AST structural signals. Identify the primary algorithmic paradigm and the most specific algorithm pattern. Determine the expected time and auxiliary space complexity. Use both the AST signals and actual code behavior rather than relying on variable names or superficial syntax. Return exactly one valid JSON object matching the required schema. Do not include Markdown, code fences, or additional text.","input":"AST Signals:\n{\n  \"language\": \"python\",\n  \"has_recursion\": false,\n  \"has_nested_loops\": true,\n  \"has_while_loop\": true,\n  \"has_for_loop\": true,\n  \"uses_two_pointers\": true,\n  \"uses_hash_set\": true,\n  \"uses_hash_map\": false,\n  \"uses_stack\": false,\n  \"uses_queue\": false,\n  \"uses_heap\": false,\n  \"uses_sorting\": false,\n  \"uses_binary_search\": false,\n  \"has_early_termination\": false,\n  \"has_sliding_window_pattern\": true\n}\n\nSource Code:\ndef f(s):\n    l = 0\n    seen = set()\n    res = 0\n\n    for r in range(len(s)):\n        while s[r] in seen:\n            seen.remove(s[l])\n            l += 1\n\n        seen.add(s[r])\n        res = max(res, r - l + 1)\n\n    return res\n\nTask:\nClassify the algorithm and explain the structural evidence supporting your classification.","output":"{\"paradigm\":\"Two Pointers & Sliding Window\",\"algorithm\":\"Variable-Size Sliding Window\",\"subcategory\":\"Longest Substring Without Repeating Characters\",\"data_structures\":[\"Hash Set\"],\"techniques\":[\"Two Pointers\",\"Sliding Window\",\"Dynamic Window Adjustment\"],\"time_complexity\":\"O(n)\",\"space_complexity\":\"O(min(n, m))\",\"complexity_assumptions\":\"Expected O(1) hash set operations; n is the input string length and m is the size of the character set.\",\"ast_evidence\":[\"A for-loop advances the right boundary through the input.\",\"A while-loop moves the left boundary forward when the current character is already in the set.\",\"A hash set tracks characters currently inside the window.\",\"The window length is calculated using the difference between the right and left boundaries.\"],\"reason\":\"This is a variable-size sliding window algorithm using two pointers and a hash set. The right pointer expands the window, while the left pointer contracts it until the current character is unique. Each character enters and leaves the window at most once, resulting in linear expected time complexity.\"}"
```

## Recommended dataset categories

| Category | Suggested examples |
|---|---:|
| Sliding Window | 200 |
| Two Pointers | 200 |
| Binary Search | 200 |
| DFS / BFS | 300 |
| Dynamic Programming | 300 |
| Greedy | 200 |
| Backtracking | 150 |
| Sorting | 150 |
| Stack / Monotonic Stack | 150 |
| Heap / Priority Queue | 150 |
| Graph Algorithms | 200 |
| Other Algorithms | 100 |

These are initial targets, not mandatory proportions. Adjust them to reflect the algorithms your extension needs to recognize.

## Dataset diversity

Include different implementations of the same algorithm.

For example:

```python
def sliding_window(s):
    left = 0
    seen = set()

    for right in range(len(s)):
        while s[right] in seen:
            seen.remove(s[left])
            left += 1

        seen.add(s[right])
```

And an obfuscated version:

```python
def f(x):
    a = 0
    b = set()

    for c in range(len(x)):
        while x[c] in b:
            b.remove(x[a])
            a += 1

        b.add(x[c])
```

Aim for approximately 40% examples with renamed or less descriptive variables.

**Important:** Generate AST signals using the exact same Tree-sitter feature extraction logic used by your browser extension. Do not manually invent AST values.

## Where to get the data

You can build your dataset from:

1. Public algorithm problem repositories.
2. Open-source programming repositories.
3. Existing datasets on Hugging Face.
4. Your own algorithm implementations.
5. Synthetic examples generated using Python.

Check the licenses of source repositories and datasets before using their code.

Do not automatically trust generated labels. Verify algorithm names, complexity, and AST features.

## Recommended dataset split

```text
dataset/
    train.jsonl       # 80%
    validation.jsonl  # 10%
    test.jsonl        # 10%
```

Split by original problem or implementation family before generating variations. Otherwise, nearly identical code may appear in both training and testing, producing misleading accuracy results.

---

# Step 2: Set Up the Python Environment

Use a GPU machine for QLoRA training.

Recommended environments:

- Google Colab with NVIDIA T4 (16 GB VRAM).
- Kaggle GPU environments.
- Local NVIDIA GPU with sufficient VRAM.

Install dependencies:

```bash
pip install torch transformers datasets accelerate peft bitsandbytes trl
pip install optimum[onnxruntime] onnxruntime-genai
```

For reproducibility, record the package versions used in your successful training and export environment.

---

# Step 3: Fine-Tune with QLoRA

Create:

```text
train_and_merge.py
```

## 3.1 Load the model

```python
import torch

from datasets import load_dataset
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
)

from peft import (
    LoraConfig,
    PeftModel,
    prepare_model_for_kbit_training,
)

from trl import SFTTrainer, SFTConfig

MODEL_ID = "Qwen/Qwen2.5-Coder-1.5B-Instruct"

ADAPTER_DIR = "./qwen-algo-lora"
MERGED_DIR = "./qwen-algo-merged-fp16"

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)

if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token
```

## 3.2 Configure 4-bit quantization

```python
bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.float16,
    bnb_4bit_use_double_quant=True,
)

model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    quantization_config=bnb_config,
    device_map="auto",
)

model.config.use_cache = False

model = prepare_model_for_kbit_training(model)
```

## 3.3 Configure LoRA

```python
peft_config = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM",

    target_modules=[
        "q_proj",
        "k_proj",
        "v_proj",
        "o_proj",
        "gate_proj",
        "up_proj",
        "down_proj",
    ],
)
```

## 3.4 Load and format the dataset

```python
dataset = load_dataset(
    "json",
    data_files={
        "train": "dataset/train.jsonl",
        "validation": "dataset/validation.jsonl",
    },
)

def format_chat(example):
    messages = [
        {
            "role": "system",
            "content": example["instruction"],
        },
        {
            "role": "user",
            "content": example["input"],
        },
        {
            "role": "assistant",
            "content": example["output"],
        },
    ]

    return {
        "text": tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=False,
        )
    }

dataset = dataset.map(format_chat)
```

## 3.5 Configure training

```python
training_args = SFTConfig(
    output_dir="./results",

    per_device_train_batch_size=2,
    gradient_accumulation_steps=8,

    learning_rate=2e-4,
    num_train_epochs=3,

    fp16=True,
    gradient_checkpointing=True,

    logging_steps=10,
    save_strategy="epoch",
    eval_strategy="epoch",

    max_length=512,
    dataset_text_field="text",

    report_to="none",
)
```

The batch size and sequence length are starting points. Adjust them according to available VRAM.

## 3.6 Start training

```python
trainer = SFTTrainer(
    model=model,
    processing_class=tokenizer,
    train_dataset=dataset["train"],
    eval_dataset=dataset["validation"],
    peft_config=peft_config,
    args=training_args,
)

trainer.train()

trainer.model.save_pretrained(ADAPTER_DIR)
tokenizer.save_pretrained(ADAPTER_DIR)
```

This produces your LoRA adapter.

---

# Step 4: Merge LoRA into the FP16 Model

The QLoRA training model is not the model you should directly export to ONNX.

Reload the original base model in FP16 and merge the adapter.

```python
del trainer
del model

torch.cuda.empty_cache()

base_fp16 = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    torch_dtype=torch.float16,
    device_map="cpu",
)

merged_model = PeftModel.from_pretrained(
    base_fp16,
    ADAPTER_DIR,
)

merged_model = merged_model.merge_and_unload()

merged_model.save_pretrained(MERGED_DIR)
tokenizer.save_pretrained(MERGED_DIR)

print("Merged model saved:", MERGED_DIR)
```

The result:

```text
qwen-algo-merged-fp16/
    config.json
    generation_config.json
    model.safetensors
    tokenizer.json
    tokenizer_config.json
```

The exact file layout can vary.

---

# Step 5: Export the Model to ONNX

First, export the merged FP16 model.

```bash
optimum-cli export onnx \
    --model ./qwen-algo-merged-fp16 \
    --task text-generation-with-past \
    --dtype fp16 \
    ./onnx-fp16
```

Check that the exported model includes the necessary generation and tokenizer files.

## Important: Browser compatibility

ONNX INT4 quantization is not a single universal format.

There are different deployment routes:

**Route A: Transformers.js**

Use a model repository containing a Transformers.js-compatible ONNX export and quantized weights. Transformers.js supports dtypes such as `q4` and `q4f16` for supported models.

**Route B: ONNX Runtime GenAI**

Use the ONNX Runtime GenAI builder and its WebGPU execution provider, following the builder's model-specific requirements.

Do not assume that an arbitrary INT4 ONNX model generated through ONNX Runtime GenAI can automatically be loaded by Transformers.js.

Check the actual output format and runtime compatibility before deployment.

Useful references:

- https://huggingface.co/docs/transformers.js/guides/dtypes
- https://github.com/microsoft/onnxruntime-genai

---

# Step 6: Verify the Exported Model

Before deploying the model, test its output against examples that were not present in the training dataset.

Example expected output:

```json
{
  "paradigm": "Dynamic Programming",
  "algorithm": "Recursive Fibonacci",
  "time_complexity": "O(2^n)",
  "space_complexity": "O(n)",
  "reason": "The function recursively calculates overlapping Fibonacci subproblems."
}
```

Validate:

- Is the JSON valid?
- Is the algorithm classification correct?
- Are complexity estimates correct?
- Does the model use the AST signals?
- Does it work with obfuscated variables?
- Does it handle unfamiliar code structures?

Measure exact JSON validity and field-level classification accuracy, not just training loss.

Also compare FP16 and INT4 outputs to detect quantization-related accuracy degradation.

---

# Step 7: Browser Deployment

The final architecture:

```text
Chrome Extension
       |
       v
Tree-sitter
       |
       v
AST Feature Extraction
       |
       v
Raw Code + AST Signals
       |
       v
Transformers.js
       |
       v
ONNX Model (Q4)
       |
       v
JSON Algorithm Classification
       |
       v
Extension UI
```

Suggested extension structure:

```text
algorithm-detector/
│
├── manifest.json
│
├── src/
│   ├── background.js
│   ├── content.js
│   ├── offscreen.js
│   ├── sidepanel.html
│   └── sidepanel.js
│
├── models/
│   └── qwen-algo-onnx/
│
├── tree-sitter/
│
└── package.json
```

Use WebGPU when supported and provide an appropriate fallback for browsers without compatible WebGPU support.

## Important 8 GB RAM consideration

An INT4 model file of approximately 850 MB is only a possible estimate, not a guaranteed output size.

Actual memory usage includes:

- Model weights
- KV cache
- Intermediate tensors
- WASM/WebGPU memory
- Browser overhead
- Extension overhead

Benchmark the complete extension on an 8 GB machine rather than relying only on the downloaded model size.

---

# Final Checklist

- [ ] Collect and verify algorithm examples.
- [ ] Extract Tree-sitter AST signals.
- [ ] Generate 1,500–3,000 JSONL records.
- [ ] Create training, validation, and test splits.
- [ ] Fine-tune Qwen2.5-Coder-1.5B using QLoRA.
- [ ] Save LoRA adapters.
- [ ] Merge adapters into FP16 base weights.
- [ ] Export to ONNX.
- [ ] Quantize using a compatible deployment workflow.
- [ ] Test model accuracy and JSON validity.
- [ ] Benchmark memory consumption.
- [ ] Integrate into the Chrome extension.

**Final objective:** A locally running algorithm-classification model that receives Tree-sitter AST signals and source code, then returns structured algorithm classifications without requiring a cloud inference API.

Complete offline algorithm-recognition model pipeline
We're going to build two versions of the same system and compare them:
- Model A: Qwen2.5-Coder-0.5B-Instruct
- Model B: Qwen2.5-Coder-1.5B-Instruct
Both will be fine-tuned directly on your algorithm dataset, without using a 7B teacher.

Your final deployment target is a Chrome extension that works entirely in the browser, with no Python backend, no local server and no cloud API.

There is one important engineering constraint: under 500 MB is a target for the model artifact, not a guarantee that the complete browser extension will use less than 500 MB of RAM. The 0.5B model is our primary deployment candidate. The 1.5B model is our accuracy comparison candidate and may not meet the file-size target.
1. Final architecture
Development laptop

RTX 3050 6GB · Ubuntu · 16GB RAM


Qwen 0.5B
Primary
Fine-tune and export


Qwen 1.5B
Comparison
Fine-tune and export




Model conversion and quantization

ONNX-compatible export · INT8/INT4 evaluation


Chrome Extension
Fully offline
ONNX Runtime Web + JavaScript analysis engine


The model identifies algorithms and produces structured explanations. A separate static analyzer checks complexity and code structure. This separation is important because a small language model can make mathematical mistakes.
2. Model selection and size targets
Property	0.5B	1.5B
Base parameters	0.5 billion	1.5 billion
Fine-tuning	LoRA / QLoRA	QLoRA
Target artifact	Under 500 MB	Comparison target
Browser deployment	Preferred	Experimental
8GB RAM target	More practical	More demanding

These are deployment goals, not guaranteed converted model sizes.

My recommendation is to use the 0.5B model as the default and only ship the 1.5B model if its measured accuracy improvement justifies the extra memory.
3. The actual model-size mathematics
The Hugging Face repositories show approximately 988 MB for the 0.5B BF16 checkpoint and 3.09 GB for the 1.5B BF16 checkpoint. 

Qwen/Qwen2.5-Coder-0.5B-Instruct at main+1

At four bits per parameter, the theoretical weight-only sizes are:
Model	Theoretical INT4 weights	Under 500 MB?
0.5B	~250 MB	Yes, potentially
1.5B	~750 MB	No

Actual artifacts will be larger because of quantization scales, metadata, embeddings, tokenizer files and ONNX graph overhead.

Important decision: We can train and compare both models, but only the 0.5B model is a realistic candidate for your under-500-MB requirement.
4. Project structure
Let's use this final structure:
algorithm-ai/
│
├── training/
│   ├── dataset/
│   │   ├── train.jsonl
│   │   ├── validation.jsonl
│   │   └── test.jsonl
│   │
│   ├── train.py
│   ├── merge_adapter.py
│   ├── export_onnx.py
│   ├── quantize.py
│   └── evaluate.py
│
├── models/
│   ├── qwen-05b/
│   │   ├── adapter/
│   │   ├── merged/
│   │   └── onnx/
│   │
│   └── qwen-15b/
│       ├── adapter/
│       ├── merged/
│       └── onnx/
│
└── extension/
    ├── manifest.json
    ├── package.json
    ├── vite.config.js
    │
    ├── src/
    │   ├── popup.html
    │   ├── popup.js
    │   ├── popup.css
    │   ├── inference.js
    │   ├── tokenizer.js
    │   ├── analyzer.js
    │   └── complexity.js
    │
    ├── models/
    │   └── qwen-05b/
    │       ├── model.onnx
    │       ├── config.json
    │       ├── tokenizer.json
    │       ├── tokenizer_config.json
    │       └── generation_config.json
    │
    └── dist/


The extension's models directory will contain only the final deployed model, not the training checkpoints.

Part A — Fine-tune both Qwen models
5. Install training dependencies
On Ubuntu:
mkdir algorithm-ai
cd algorithm-ai

python3 -m venv .venv
source .venv/bin/activate

pip install --upgrade pip

pip install \
    torch \
    transformers \
    datasets \
    peft \
    accelerate \
    bitsandbytes \
    scikit-learn \
    safetensors


Check CUDA:
python -c "import torch; print(torch.cuda.is_available()); print(torch.cuda.get_device_name(0))"


Use a compatible PyTorch/CUDA installation for your NVIDIA driver. If the 1.5B model exceeds VRAM, prioritize the 0.5B model rather than forcing both runs.
6. Prepare the training dataset
We want the model to receive source code and return structured algorithm analysis.

Example training/dataset/train.jsonl:
{"language":"python","code":"def binary_search(a, x):\n    l, r = 0, len(a)-1\n    while l <= r:\n        m = (l+r)//2\n        if a[m] == x: return m\n        if a[m] < x: l = m+1\n        else: r = m-1\n    return -1","output":{"algorithm":"Binary Search","category":"Searching","paradigm":"Divide and Conquer","best_time":"O(1)","average_time":"O(log n)","worst_time":"O(log n)","space":"O(1)"}}
{"language":"python","code":"def linear_search(a, x):\n    for i, v in enumerate(a):\n        if v == x: return i\n    return -1","output":{"algorithm":"Linear Search","category":"Searching","paradigm":"Brute Force","best_time":"O(1)","average_time":"O(n)","worst_time":"O(n)","space":"O(1)"}}
{"language":"cpp","code":"void bubbleSort(vector<int>& a) { for(int i=0;i<a.size();i++) for(int j=0;j+1<a.size()-i;j++) if(a[j]>a[j+1]) swap(a[j],a[j+1]); }","output":{"algorithm":"Bubble Sort","category":"Sorting","paradigm":"Brute Force","best_time":"O(n)","average_time":"O(n^2)","worst_time":"O(n^2)","space":"O(1)"}}


Add diverse implementations in Python, C, C++, Java, JavaScript, TypeScript, Go, Rust and other languages.

Do not create multiple copies of identical code with different labels. Include negative examples, hybrid algorithms and examples where the algorithm is unknown.

Recommended initial dataset: 3,000–5,000 carefully verified examples. Split by problem or source repository so similar implementations do not leak between training and test data.
7. Training script
We'll use LoRA/QLoRA. This trains a small adapter rather than all the model weights.

Create training/train.py:
    prepare_model_for_kbit_training,)parser = argparse.ArgumentParser()parser.add_argument("--size", choices=["05b", "15b"], required=True)args = parser.parse_args()MODELS = {    "05b": "Qwen/Qwen2.5-Coder-0.5B-Instruct",    "15b": "Qwen/Qwen2.5-Coder-1.5B-Instruct",}MODEL_NAME = MODELS[args.size]OUTPUT_DIR = f"models/qwen-{args.size}/adapter"MAX_LENGTH = 512# 4-bit quantizationquant_config = BitsAndBytesConfig(    load_in_4bit=True,    bnb_4bit_quant_type="nf4",    bnb_4bit_compute_dtype=torch.float16,    bnb_4bit_use_double_quant=True,)tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)if tokenizer.pad_token is None:    tokenizer.pad_token = tokenizer.eos_tokenmodel = AutoModelForCausalLM.from_pretrained(    MODEL_NAME,    quantization_config=quant_config,    device_map={"": 0},    torch_dtype=torch.float16,    low_cpu_mem_usage=True,)model.config.use_cache = Falsemodel = prepare_model_for_kbit_training(model)lora_config = LoraConfig(    r=8,    lora_alpha=16,    lora_dropout=0.05,    bias="none",    task_type="CAUSAL_LM",    target_modules=[        "q_proj",        "k_proj",        "v_proj",        "o_proj",        "gate_proj",        "up_proj",        "down_proj",    ],)model = get_peft_model(model, lora_config)model.print_trainable_parameters()# Datasetdataset = load_dataset(    "json",    data_files={        "train": "training/dataset/train.jsonl",



Run the two experiments separately:
python training/train.py --size 05b


Then:
python training/train.py --size 15b


For the 1.5B experiment, start with a sequence length of 256 if you encounter OOM. The 1.5B run is not guaranteed to fit your 6GB GPU, even with QLoRA.
8. Merge the LoRA adapter
The trained adapter is not a standalone model. It needs the original Qwen model.

Create training/merge_adapter.py:
import argparseimport torchfrom transformers import AutoModelForCausalLM, AutoTokenizerfrom peft import PeftModelparser = argparse.ArgumentParser()parser.add_argument("--size", choices=["05b", "15b"], required=True)args = parser.parse_args()models = {    "05b": "Qwen/Qwen2.5-Coder-0.5B-Instruct",    "15b": "Qwen/Qwen2.5-Coder-1.5B-Instruct",}base_name = models[args.size]adapter_path = f"models/qwen-{args.size}/adapter"output_path = f"models/qwen-{args.size}/merged"tokenizer = AutoTokenizer.from_pretrained(adapter_path)base = AutoModelForCausalLM.from_pretrained(    base_name,    torch_dtype=torch.float16,    device_map="cpu",    low_cpu_mem_usage=True,)model = PeftModel.from_pretrained(    base,    adapter_path,)model = model.merge_and_unload()model.save_pretrained(    output_path,    safe_serialization=True,    max_shard_size="1GB",)tokenizer.save_pretrained(output_path)print("Merged model:", output_path)



Run:
python training/merge_adapter.py --size 05b
python training/merge_adapter.py --size 15b


The merged model contains the base weights plus your fine-tuned adapter. It is not yet compressed to the final deployment size.
9. Convert the models to ONNX
We will use Hugging Face Optimum ONNX.

ONNX represents the model as a computation graph that can be loaded by ONNX Runtime. Optimum provides an exporter for supported Transformers architectures. 

Hugging Face+1

Install:
pip install "optimum[onnx]" onnx onnxruntime


Create training/export_onnx.py:
import argparseimport subprocessparser = argparse.ArgumentParser()parser.add_argument("--size", choices=["05b", "15b"], required=True)args = parser.parse_args()source = f"models/qwen-{args.size}/merged"destination = f"models/qwen-{args.size}/onnx"command = [    "optimum-cli",    "export",    "onnx",    "--model", source,    "--task", "text-generation-with-past",    "--dtype", "fp16",    destination,]subprocess.run(command, check=True)print("ONNX export completed:", destination)



Execute:
python training/export_onnx.py --size 05b
python training/export_onnx.py --size 15b


Important: Decoder-only LLM export is more complicated than image-classifier export. The generated model may contain separate decoder and past-key/value graph files. Check that all required files are present and that the exported model produces the same results as the PyTorch model before quantization.
10. Quantize ONNX to INT4
This is the critical compression stage.

ONNX Runtime has weight-only 4-bit quantization functionality for supported matrix multiplication graphs. 

onnxruntime+1

Install or update:
pip install --upgrade onnx onnxruntime


Create training/quantize.py:
import argparseimport osimport onnxfrom onnxruntime.quantization.matmul_4bits_quantizer import (    MatMul4BitsQuantizer,    DefaultWeightOnlyQuantConfig,)parser = argparse.ArgumentParser()parser.add_argument("--size", choices=["05b", "15b"], required=True)args = parser.parse_args()source_dir = f"models/qwen-{args.size}/onnx"output_dir = f"models/qwen-{args.size}/onnx-int4"os.makedirs(output_dir, exist_ok=True)for filename in os.listdir(source_dir):    if not filename.endswith(".onnx"):        continue    source = os.path.join(source_dir, filename)    destination = os.path.join(output_dir, filename)



The exact quantizer API and supported ONNX operators depend on your ONNX Runtime version. Pin a tested version before automating this step. Do not assume every exported graph will be quantized successfully.

Also, an INT4 ONNX graph is not automatically compatible with every ONNX Runtime Web execution provider. We must validate the actual graph in the browser.
Measure the actual model size
Create training/measure.py:
import osimport sysfolder = sys.argv[1]total = 0for root, _, files in os.walk(folder):    for filename in files:        path = os.path.join(root, filename)        total += os.path.getsize(path)print("Total MB:", round(total / 1024**2, 2))



Run:
python training/measure.py models/qwen-05b/onnx-int4
python training/measure.py models/qwen-15b/onnx-int4


Deployment acceptance criterion
The complete 0.5B model bundle, including all ONNX graph shards and tokenizer files, must be under 500 MB. If it isn't, don't ship it under that requirement.

Part B — Browser inference
11. Choose the browser runtime
I recommend starting with ONNX Runtime Web using WASM, then testing WebGPU as an optional accelerator.

Why?
- WASM supports a wider range of browsers.
- WebGPU can accelerate supported operations.
- Neither requires a Python server.
- Both run inside the browser.
ONNX Runtime documents both browser deployment and the WebGPU and WASM execution providers. 

onnxruntime+2

Runtime selection
WASM CPU
Default

Broad compatibility and predictable fallback.

WebGPU
Optional

Use when available and when the exported graph's operators are supported.

For the first browser implementation, use Transformers.js as the tokenizer and model-loading integration layer, backed by ONNX Runtime Web. It provides browser inference without a server. Transformers.js documentation.
12. Extension build configuration
Inside extension/, create package.json:
{
  "name": "algorithm-intelligence",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "vite build"
  },
  "dependencies": {
    "@huggingface/transformers": "^3.7.0",
    "onnxruntime-web": "^1.21.0"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  }
}


These are illustrative dependency versions; pin the exact versions you test together.

Install:
npm install


Create vite.config.js:
import { defineConfig } from "vite";

export default defineConfig({
    base: "./",

    build: {
        outDir: "dist",
        emptyOutDir: true,
        rollupOptions: {
            input: {
                popup: "src/popup.html"
            }
        }
    }
});


Create manifest.json:
{
  "manifest_version": 3,
  "name": "Algorithm Intelligence",
  "version": "1.0.0",

  "description": "Offline algorithm recognition and complexity analysis.",

  "permissions": [
    "activeTab",
    "scripting"
  ],

  "action": {
    "default_popup": "popup.html"
  },

  "content_security_policy": {
    "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
  }
}


Build the extension and copy the manifest and model files into the final dist package as part of your build process.
13. Browser model loader
Create src/inference.js:

This is the browser-side integration for a Transformers.js-compatible local ONNX model. It assumes you have prepared the converted model in the Transformers.js directory layout; a raw Optimum ONNX export is not automatically interchangeable with that layout.
import {
    pipeline,
    env
} from "@huggingface/transformers";

// Absolutely no remote model downloads.
env.allowRemoteModels = false;
env.allowLocalModels = true;

// Model files are bundled with the extension.
env.localModelPath = chrome.runtime.getURL("models/");

// Browser caching.
env.useBrowserCache = true;

let generator = null;
let loading = null;

export async function loadModel() {
    if (generator) return generator;

    if (!loading) {
        loading = pipeline(
            "text-generation",
            "qwen-05b",
            {
                device: "wasm",
                dtype: "q4"
            }
        ).then(model => {
            generator = model;
            return model;
        }).catch(error => {
            loading = null;
            throw error;
        });
    }

    return loading;
}

export async function analyzeWithModel(code, language) {
    const model = await loadModel();

    const prompt = `
<|im_start|>system
You are an algorithm classification engine.
Return only valid JSON.
Identify the primary algorithm, category,
paradigm, best, average and worst time complexity,
and auxiliary space complexity.
If uncertain, return Unknown.
<|im_end|>
<|im_start|>user
Language: ${language}

Code:
\`\`\`
${code}
\`\`\`

Return JSON only.
<|im_end|>
<|im_start|>assistant
`;

    const output = await model(prompt, {
        max_new_tokens: 180,
        do_sample: false,
        return_full_text: false
    });

    const generated = output[0]?.generated_text || "";

    const start = generated.indexOf("{");
    const end = generated.lastIndexOf("}");

    if (start < 0 || end < start) {
        throw new Error("Invalid model response");
    }

    return JSON.parse(generated.slice(start, end + 1));
}


This loader is a model integration template, not a claim that every Optimum-exported Qwen graph will load with dtype: "q4". You must validate the converted model layout and operator support. Transformers.js and ONNX Runtime Web support browser inference, but supported model artifacts and execution providers matter. 

GitHub+2

14. Add the complexity validation layer
Create src/complexity.js:
export function validateAnalysis(result, staticFeatures) {
    const warnings = [];

    if (!result || !result.algorithm) {
        return {
            valid: false,
            warnings: ["No algorithm identified."]
        };
    }

    const unknown = value =>
        !value || value.toLowerCase() === "unknown";

    if (unknown(result.worst_time)) {
        warnings.push(
            "Worst-case complexity could not be determined."
        );
    }

    if (staticFeatures.recursive && unknown(result.space)) {
        warnings.push(
            "Recursive auxiliary space requires further analysis."
        );
    }

    return {
        valid: true,
        warnings
    };
}


This is only a basic validation layer. It does not prove that the model's complexity answer is correct. Your eventual AST-based analyzer should calculate loop bounds and recursive recurrences independently.
15. Connect everything to the popup
Create src/analyzer.js:
import { analyzeWithModel } from "./inference.js";

export async function analyzeCode(code, language) {
    if (!code || code.trim().length < 10) {
        throw new Error("Please select a valid code implementation.");
    }

    if (code.length > 12000) {
        throw new Error("Selected code is too large.");
    }

    return await analyzeWithModel(code, language);
}


Create src/popup.js:
import { analyzeCode } from "./analyzer.js";

const button = document.getElementById("analyze");
const status = document.getElementById("status");

button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "Loading local model...";

    try {
        const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        const result = await chrome.scripting.executeScript({
            target: {
                tabId: tab.id
            },
            func: () => ({
                code: window.getSelection()?.toString() || "",
                language:
                    document.querySelector("pre code")?.className || ""
            })
        });

        const selected = result[0].result;

        if (!selected.code.trim()) {
            throw new Error("Select code first.");
        }

        const analysis = await analyzeCode(
            selected.code,
            selected.language
        );

        document.getElementById("results").hidden = false;

        document.getElementById("algorithm").textContent =
            analysis.algorithm || "Unknown";

        document.getElementById("category").textContent =
            analysis.category || "Unknown";

        document.getElementById("paradigm").textContent =
            analysis.paradigm || "Unknown";

        document.getElementById("time").textContent =
            analysis.worst_time || "Unknown";

        document.getElementById("space").textContent =
            analysis.space || "Unknown";

        status.textContent = "Analysis completed.";

    } catch (error) {
        status.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});


The popup should also have a model-loading indicator, a fallback to static analysis, and a warning whenever the model returns invalid or uncertain output.

Part C — Compare model performance
16. Build a proper evaluation benchmark
Do not select the model based on file size alone.

Evaluate both models on the same unseen test dataset.
Metric	What it measures
Algorithm accuracy	Correct algorithm identification
Category accuracy	Searching, Sorting, Graph, etc.
Paradigm accuracy	Greedy, DP, Divide and Conquer
Complexity accuracy	Correct Big-O result
JSON validity	Valid structured output
Inference time	Time to analyze code
Model size	Total deployed artifact size

I recommend this evaluation priority:
1. Algorithm identification accuracy.
2. Worst-case complexity accuracy.
3. Category accuracy.
4. Model size.
5. Inference speed.
You should separately measure performance on unseen languages and hybrid algorithms.
Model comparison report
Create a CSV after evaluating each model:
model,size_mb,algorithm_accuracy,complexity_accuracy,json_accuracy,latency_ms
qwen-05b,,,,,
qwen-15b,,,,,


Do not fill these numbers with estimates. Obtain them from actual browser tests.
17. Build and install your extension
Run:
cd extension

npm install
npm run build


Copy the manifest and model assets into the build output.

Your final distributable should resemble:
dist/
│
├── manifest.json
├── popup.html
├── assets/
│
├── models/
│   └── qwen-05b/
│       ├── config.json
│       ├── tokenizer.json
│       └── onnx/
│           └── model.onnx
│
└── wasm/
    └── ONNX runtime WASM files


The actual ONNX directory may contain multiple graph files and external weight shards. Include all of them.

Install:
1. Open chrome://extensions.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select dist.
5. Open a coding website.
6. Select an implementation.
7. Click Analyze.
Verify that it is genuinely offline
After the first installation:
- Disconnect the internet.
- Reload Chrome.
- Open the extension.
- Analyze selected code.
- Check Chrome DevTools Network for failed remote requests.
- Confirm that all model, tokenizer and WASM files are loaded locally.
A model download or remote fallback must not be required.
18. Important browser performance considerations
ONNX Runtime Web supports WASM CPU inference and WebGPU acceleration, but WebGPU operator support is narrower than WASM. 

onnxruntime+1

For your 8GB RAM target:
Setting	Starting recommendation
Model	0.5B INT4
Input code	Maximum 12,000 characters
Generation	100–180 tokens
Concurrent inference	1
Execution	WASM first
WebGPU	Optional
Model loading	Lazy loading
Browser caching	Enabled

One more consideration: a 500MB model file can require considerably more than 500MB of working memory during inference. Browser memory also includes the tokenizer, ONNX runtime, activations and key/value cache.

My final recommendation
Recommended product configuration
Qwen2.5-Coder-0.5B
Ship candidate

- Direct QLoRA fine-tuning.
- INT4 weight quantization.
- Browser-compatible ONNX conversion.
- Transformers.js / ONNX Runtime Web.
- Fully offline Chrome extension.

Qwen2.5-Coder-1.5B

Keep as a comparison experiment. Its theoretical INT4 weight size alone is around 750MB, so it cannot meet the strict 500MB target.

Static analysis engine

Use alongside either model to validate algorithm patterns and complexity. It should be able to operate without loading the neural model.

19. The one thing I would change in your project
I would actually run two independent analysis engines:
- Engine A — ML: Recognizes the algorithm and its paradigm.
- Engine B — Static analysis: Checks loops, recursion, data structures and complexity.
Then combine their results.

This gives you a useful fallback if the tiny model is uncertain, and avoids relying on a 500MB generative model for every single operation.

Technical references
- Qwen 0.5B model
- Qwen 1.5B model
- PEFT fine-tuning
- Optimum ONNX
- ONNX Runtime Web
- Transformers.js
One honest caveat: This is a complete development blueprint with training and integration code, but not a verified ready-to-install binary. The Qwen-to-ONNX-to-browser quantization path needs an actual compatibility test, particularly for INT4 decoder graphs. I would validate the 0.5B model on one representative Chrome installation before building the full extension around it.