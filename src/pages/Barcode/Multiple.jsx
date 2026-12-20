import React, { useState, useRef, useEffect } from "react";
import Barcode from "react-barcode";
import html2canvas from "html2canvas";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { useUser } from "../../context/UserContext";
import { IoIosWifi } from "react-icons/io";
import { IoIosBatteryFull } from "react-icons/io";
import { HiBars3 } from "react-icons/hi2";
import { IoRadioButtonOn } from "react-icons/io5";
import { IoIosArrowBack } from "react-icons/io";

import domToImage from "dom-to-image";

// localization object remains the same
const localization = {
    English: {
        language: "Language",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choose Identifier",
        generateAuto: "Generate Auto",
        submit: "SUBMIT",
        generateNewBarcode: "GENERATE NEW BARCODE",
        coinsNotEnough: "COINS NOT ENOUGH",
        downloadBarcode: "Download Barcode",
        theme: "Theme",
        dark: "Dark",
        light: "Light",
        deviceInfo: "Device Info",
        cancel: "Cancel",
        ok: "OK",
        identifierNote: "Note: If you select EID or SN, make sure your file doesn't contain both identifiers in the same record. The file should contain either EID or SN, not both.",
        file: "Excel file",
        aturan: "Must use a template file available at the following link!",
        downloadexcel: "Download Excel Template"
    },
    Indonesia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Identifier",
        generateAuto: "Generate Otomatis",
        submit: "KIRIM",
        generateNewBarcode: "GENERATE BARCODE BARU",
        coinsNotEnough: "KOIN TIDAK CUKUP",
        downloadBarcode: "Unduh Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Terang",
        deviceInfo: "Info Perangkat",
        cancel: "Batal",
        ok: "OK",
        identifierNote: "Catatan: Jika Anda memilih EID atau SN, pastikan file Anda tidak mengandung kedua pengidentifikasi dalam satu catatan. File harus berisi EID atau SN, tidak keduanya.",
        file: "File Excel",
        aturan: "Wajib menggunakan file template sesuai dengan yang tersedia di tautan berikut!",
        downloadexcel: "Download Template Excel"
    },
    Thailand: {
        language: "ภาษา",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "เลือกตัวระบุ",
        generateAuto: "สร้างอัตโนมัติ",
        submit: "ส่ง",
        generateNewBarcode: "สร้างบาร์โค้ดใหม่",
        coinsNotEnough: "เหรียญไม่เพียงพอ",
        downloadBarcode: "ดาวน์โหลดบาร์โค้ด",
        theme: "ธีม",
        dark: "มืด",
        light: "สว่าง",
        deviceInfo: "ข้อมูลอุปกรณ์",
        cancel: "ยกเลิก",
        ok: "ตกลง",
        identifierNote: "หมายเหตุ: หากคุณเลือก EID หรือ SN ตรวจสอบให้แน่ใจว่าไฟล์ของคุณไม่มีทั้งสองตัวระบุในบันทึกเดียวกัน ไฟล์ควรมี EID หรือ SN เพียงอย่างใดอย่างหนึ่ง",
        file: "ไฟล์ Excel",
        aturan: "ต้องใช้ไฟล์เทมเพลตที่มีอยู่ในลิงก์ต่อไปนี้!",
        downloadexcel: "ดาวน์โหลดเทมเพลต Excel"
    },
    Malaysia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Pengecam",
        generateAuto: "Jana Automatik",
        submit: "HANTAR",
        generateNewBarcode: "JANA BARCODE BARU",
        coinsNotEnough: "SYILING TAK MENCUKUPI",
        downloadBarcode: "Muat Turun Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Cerah",
        deviceInfo: "Maklumat Peranti",
        cancel: "Batal",
        ok: "OK",
        identifierNote: "Nota: Jika anda memilih EID atau SN, pastikan fail anda tidak mengandungi kedua-dua pengecam dalam rekod yang sama. Fail mestilah mengandungi sama ada EID atau SN, bukan kedua-duanya.",
        file: "Fail Excel",
        aturan: "Wajib menggunakan fail templat yang tersedia di pautan berikut!",
        downloadexcel: "Muat Turun Templat Excel"
    },
    Korea: {
        language: "언어",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "식별자 선택",
        generateAuto: "자동 생성",
        submit: "제출",
        generateNewBarcode: "새 바코드 생성",
        coinsNotEnough: "코인 부족",
        downloadBarcode: "바코드 다운로드",
        theme: "테마",
        dark: "어두운 모드",
        light: "밝은 모드",
        deviceInfo: "장치 정보",
        cancel: "취소",
        ok: "확인",
        identifierNote: "참고: EID 또는 SN을 선택할 때는 파일에 동일한 레코드에 두 식별자가 모두 포함되지 않도록 하세요. 파일에는 EID 또는 SN 중 하나만 포함되어야 합니다.",
        file: "엑셀 파일",
        aturan: "다음 링크에서 제공되는 템플릿 파일을 사용해야 합니다!",
        downloadexcel: "엑셀 템플릿 다운로드"
    },
    China: {
        language: "语言",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "选择标识符",
        generateAuto: "自动生成",
        submit: "提交",
        generateNewBarcode: "生成新条形码",
        coinsNotEnough: "硬币不足",
        downloadBarcode: "下载条形码",
        theme: "主题",
        dark: "深色",
        light: "浅色",
        deviceInfo: "设备信息",
        cancel: "取消",
        ok: "确定",
        identifierNote: "注意：如果选择EID或SN，请确保您的文件在同一记录中不包含这两个标识符。文件应仅包含EID或SN中的一个。",
        file: "Excel文件",
        aturan: "必须使用以下链接提供的模板文件！",
        downloadexcel: "下载Excel模板"
    },
    Vietnam: {
        language: "Ngôn ngữ",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Chọn định danh",
        generateAuto: "Tạo tự động",
        submit: "GỬI",
        generateNewBarcode: "TẠO MÃ VẠCH MỚI",
        coinsNotEnough: "KHÔNG ĐỦ TIỀN XU",
        downloadBarcode: "Tải xuống mã vạch",
        theme: "Chủ đề",
        dark: "Tối",
        light: "Sáng",
        deviceInfo: "Thông tin thiết bị",
        cancel: "Hủy",
        ok: "Đồng ý",
        identifierNote: "Lưu ý: Nếu bạn chọn EID hoặc SN, hãy đảm bảo rằng tệp của bạn không chứa cả hai định danh trong cùng một bản ghi. Tệp chỉ nên chứa EID hoặc SN, không phải cả hai.",
        file: "Tập tin Excel",
        aturan: "Bắt buộc sử dụng file mẫu có sẵn tại liên kết sau!",
        downloadexcel: "Tải xuống Mẫu Excel"
    },
    Spain: {
        language: "Idioma",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Elegir identificador",
        generateAuto: "Generar automáticamente",
        submit: "ENVIAR",
        generateNewBarcode: "GENERAR NUEVO CÓDIGO DE BARRAS",
        coinsNotEnough: "MONEDAS INSUFICIENTES",
        downloadBarcode: "Descargar código de barras",
        theme: "Tema",
        dark: "Oscuro",
        light: "Claro",
        deviceInfo: "Información del dispositivo",
        cancel: "Cancelar",
        ok: "Aceptar",
        identifierNote: "Nota: Si selecciona EID o SN, asegúrese de que su archivo no contenga ambos identificadores en el mismo registro. El archivo debe contener solo EID o SN, no ambos.",
        file: "Archivo Excel",
        aturan: "¡Debe usar un archivo de plantilla disponible en el siguiente enlace!",
        downloadexcel: "Descargar plantilla de Excel"
    },
    France: {
        language: "Langue",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choisir l'identifiant",
        generateAuto: "Générer automatiquement",
        submit: "ENVOYER",
        generateNewBarcode: "GÉNÉRER UN NOUVEAU CODE-BARRES",
        coinsNotEnough: "PIÈCES INSUFFISANTES",
        downloadBarcode: "Télécharger le code-barres",
        theme: "Thème",
        dark: "Sombre",
        light: "Clair",
        deviceInfo: "Informations de l'appareil",
        cancel: "Annuler",
        ok: "OK",
        identifierNote: "Remarque : Si vous sélectionnez EID ou SN, assurez-vous que votre fichier ne contient pas les deux identificateurs dans le même enregistrement. Le fichier doit contenir soit EID, soit SN, mais pas les deux.",
        file: "Fichier Excel",
        aturan: "Vous devez utiliser un fichier modèle disponible à l'adresse suivante !",
        downloadexcel: "Télécharger le modèle Excel"
    },
    Norway: {
        language: "Språk",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Velg identifikator",
        generateAuto: "Generer automatisk",
        submit: "SEND",
        generateNewBarcode: "GENERER NY STREKKODE",
        coinsNotEnough: "IKKE NOK MYNTER",
        downloadBarcode: "Last ned strekkode",
        theme: "Tema",
        dark: "Mørk",
        light: "Lys",
        deviceInfo: "Enhetsinformasjon",
        cancel: "Avbryt",
        ok: "OK",
        identifierNote: "Merk: Hvis du velger EID eller SN, må du sørge for at filen ikke inneholder begge identifikatorene i samme post. Filen bør inneholde enten EID eller SN, ikke begge.",
        file: "Excel-fil",
        aturan: "Du må bruke en mal-fil som er tilgjengelig på følgende lenke!",
        downloadexcel: "Last ned Excel-mal"
    }
};

const MultipleBarcode = () => {
    const { coins, useCoin, fetchCoins } = useUser();
    const languages = ["English", "Indonesia", "Thailand", "Malaysia", "Korea", "China", "Vietnam", "Spain", "France", "Norway"];
    const [imeiList, setImeiList] = useState("");
    const [language, setLanguage] = useState("English");
    const [selectedOption, setSelectedOption] = useState("eid");
    // Store all barcodes from the current session in this array
    const [allGeneratedBarcodes, setAllGeneratedBarcodes] = useState([]);
    const [currentBarcodes, setCurrentBarcodes] = useState([]); // Barcodes from current generation
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState("");
    const [darkMode, setDarkMode] = useState(false);
    const [validationError, setValidationError] = useState("");
    const [hasGenerated, setHasGenerated] = useState(false);
    // Add a new state to track the option used for each barcode
    const [barcodeOptions, setBarcodeOptions] = useState({});
    const barcodesContainerRef = useRef(null);

    // Generate a random time for each barcode (moved out of component body)
    const generateRandomTime = () => {
        const randomHour = Math.floor(Math.random() * 12) + 1;
        const randomMinute = Math.floor(Math.random() * 60);
        return `${randomHour.toString().padStart(2, '0')}:${randomMinute.toString().padStart(2, '0')}`;
    };

    // Clean up barcodes when unmounting (navigating away)
    useEffect(() => {
        return () => {
            // This cleanup will run when component unmounts
            setAllGeneratedBarcodes([]);
            setCurrentBarcodes([]);
            setHasGenerated(false);
            setBarcodeOptions({});
        };
    }, []);

    // Modified to combine two IMEIs into a single barcode set and add static time
    const parseImeiList = () => {
        const blocks = imeiList.trim().split(/\n\s*\n/);
        
        const result = [];
        
        blocks.forEach(block => {
            const lines = block.trim().split(/\n/);
            const imeis = lines.filter(line => /^\d+$/.test(line.trim()) && line.trim().length === 15);
            
            // If there are valid IMEIs in this block
            if (imeis.length >= 2) {
                // Generate a single entry with both IMEIs
                const meid = imeis[0].substring(0, 14);
                
                result.push({
                    imei1: imeis[0],
                    imei2: imeis[1],
                    eid: selectedOption === "eid" ? generateRandomEID() : "",
                    sn: selectedOption === "sn" ? generateRandomSN() : "",
                    meid: meid,
                    generationTime: new Date().toISOString(), // Add timestamp for identification
                    option: selectedOption, // Store the option used for this barcode
                    staticTime: generateRandomTime() // Generate unique static time for each barcode
                });
            }
        });
        
        return result;
    };

    const generateRandomEID = () => {
        const eidPrefix = "890490320050088826000";
        const randomSuffix = Array.from({ length: 32 - eidPrefix.length }, () => 
            Math.floor(Math.random() * 10)).join("");
        return eidPrefix + randomSuffix;
    };

    const generateRandomSN = () => {
        const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let randomSN = "";
        for (let i = 0; i < 12; i++) {
            randomSN += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        return randomSN;
    };

    // Modified handle radio button selection change
    const handleOptionChange = (option) => {
        setSelectedOption(option);
        setValidationError("");
        // Removed the code that resets barcodes
    };

    // Download a single barcode with enhanced quality - function remains the same
    const downloadSingleBarcode = (index) => {
        const element = document.getElementById(`barcode-${index}-phone`);
        if (!element) return;
        
        // Create a temporary container
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.top = '0';
        
        // Clone the element to avoid modifying the original
        const clone = element.cloneNode(true);
        
        // Apply scaling for higher resolution
        const scale = 2.5; // Increase scale factor for higher resolution
        clone.style.transform = `scale(${scale})`;
        clone.style.transformOrigin = 'top left';
        clone.style.width = `${element.offsetWidth}px`;
        clone.style.height = `${element.offsetHeight}px`;
        
        container.appendChild(clone);
        document.body.appendChild(container);
        
        // Higher quality options
        const options = {
            quality: 1.0, // Maximum quality
            scale: scale, // Apply scale to the rendering
            height: element.offsetHeight * scale,
            width: element.offsetWidth * scale,
            bgcolor: darkMode ? '#000000' : '#ffffff',
            style: {
                'transform': `scale(${scale})`,
                'transform-origin': 'top left',
                'margin': '0px',
                'padding': '0px'
            }
        };
        
        // Use domToImage with enhanced settings
        domToImage.toPng(clone, options)
        .then((dataUrl) => {
            const link = document.createElement("a");
            link.href = dataUrl;
            const barcode = allGeneratedBarcodes[index];
            link.download = `barcode_${index}_${barcode.imei1}_${darkMode ? 'dark' : 'light'}_HD.png`;
            link.click();
            
            // Clean up
            document.body.removeChild(container);
        })
        .catch((error) => {
            console.error("Error downloading high-resolution barcode:", error);
            alert("Failed to download barcode. Please try again.");
            document.body.removeChild(container);
        });
    };
    
    // Download all barcodes as a ZIP with improved quality
    const downloadAllBarcodes = async () => {
        if (!barcodesContainerRef.current || allGeneratedBarcodes.length === 0) return;
        
        setIsProcessing(true);
        const zip = new JSZip();
        const promises = [];
    
        // Process each barcode
        for (let i = 0; i < allGeneratedBarcodes.length; i++) {
            const element = document.getElementById(`barcode-${i}-phone`);
    
            if (element) {
                const promise = new Promise((resolve, reject) => {
                    // Create a temporary container
                    const container = document.createElement('div');
                    container.style.position = 'fixed';
                    container.style.left = '-9999px';
                    container.style.top = '0';
                    
                    // Clone the element for processing
                    const clone = element.cloneNode(true);
                    
                    // Apply scaling for higher resolution
                    const scale = 2.5; // Increase scale factor for higher resolution
                    clone.style.transform = `scale(${scale})`;
                    clone.style.transformOrigin = 'top left';
                    clone.style.width = `${element.offsetWidth}px`;
                    clone.style.height = `${element.offsetHeight}px`;
                    
                    container.appendChild(clone);
                    document.body.appendChild(container);
                    
                    // Enhanced quality options
                    const options = {
                        quality: 1.0,
                        scale: scale,
                        height: element.offsetHeight * scale,
                        width: element.offsetWidth * scale,
                        bgcolor: darkMode ? '#000000' : '#ffffff',
                        cacheBust: true,
                        style: {
                            'transform': `scale(${scale})`,
                            'transform-origin': 'top left',
                            'margin': '0px',
                            'padding': '0px'
                        }
                    };
                    
                    // Use domToImage with enhanced settings
                    domToImage.toPng(clone, options)
                    .then((dataUrl) => {
                        const base64Data = dataUrl.split(",")[1];
                        const barcode = allGeneratedBarcodes[i];
                        zip.file(`barcode_${i}_${barcode.imei1}_${darkMode ? 'dark' : 'light'}_HD.png`, base64Data, { base64: true });
                        
                        // Clean up
                        document.body.removeChild(container);
                        resolve();
                    })
                    .catch(error => {
                        console.error("Error capturing high-resolution barcode:", error);
                        document.body.removeChild(container);
                        reject(error);
                    });
                });
                
                promises.push(promise);
            }
        }
    
        try {
            await Promise.all(promises);
            const content = await zip.generateAsync({ type: "blob" });
            saveAs(content, `all_barcodes_${darkMode ? 'dark' : 'light'}_HD.zip`);
        } catch (error) {
            console.error("Error creating ZIP file:", error);
            alert("Failed to download barcodes. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Reset error states
        setError("");
        setValidationError("");
        
        // Validate that an option is selected
        if (!selectedOption) {
            setValidationError("Please select either Generate EID or Generate SN");
            return;
        }
        
        const parsedData = parseImeiList();
        if (parsedData.length === 0) {
            alert("Please enter at least one valid IMEI (15 digits)");
            return;
        }
        
        // Check if user has enough coins for all segments
        if (coins < parsedData.length) {
            setError(`Koin tidak cukup! Anda memerlukan ${parsedData.length} koin untuk ${parsedData.length} segmen barcode.`);
            return;
        }
        
        // Use one coin for EACH segment
        for (let i = 0; i < parsedData.length; i++) {
            const result = await useCoin();
            if (!result.success) {
                setError(result.message || "Could not use a credit.");
                return;
            }
        }
        
        // Refresh the coins after successful generation
        fetchCoins();
        
        // Store the selectedOption for each new barcode
        const newBarcodeOptions = {};
        parsedData.forEach((barcode, index) => {
            const barcodeIndex = allGeneratedBarcodes.length + index;
            newBarcodeOptions[barcodeIndex] = selectedOption;
        });
        
        // Update barcodeOptions state
        setBarcodeOptions(prev => ({
            ...prev,
            ...newBarcodeOptions
        }));
        
        // Add new barcodes to the existing ones
        setAllGeneratedBarcodes(prevBarcodes => [...prevBarcodes, ...parsedData]);
        // Set the current batch of generated barcodes
        setCurrentBarcodes(parsedData);
        // Mark that we've generated barcodes
        setHasGenerated(true);
        // Clear the input for next generation
        setImeiList("");
    };

    // Toggle theme between dark and light mode
    const toggleTheme = () => {
        setDarkMode(!darkMode);
    };

    // Reset the form to generate new barcodes
    const handleReset = () => {
        setCurrentBarcodes([]);
        setHasGenerated(false);
    };

    // Phone Frame Display Component for each barcode
    const PhoneFrameDisplay = ({ data, index }) => {
        const isDarkMode = darkMode;
        // Use the option that was saved with the barcode at generation time
        const showAndroidFrame = data.option === "sn";
        
        // Android frame styling for SN option
        if (showAndroidFrame) {
            return (
                <div id={`barcode-${index}-phone`} className="max-w-md mx-auto">
                    <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-100'} rounded-sm overflow-hidden border-6 p-6 ${isDarkMode ? 'border-black' : 'border-gray-300'} relative shadow-xl`}>
                        <div className={`${isDarkMode ? 'bg-zinc-800' : 'bg-gray-200'} mt-40 ${isDarkMode ? 'text-white' : 'text-black'} px-4 pb-4 pt-4 flex flex-col rounded-xl`}>
                            <h1 className="text-xl font-bold">IMEI(MEID) and SN</h1>
                            
                            {/* IMEI1 Section */}
                            <div className="mb-2 flex flex-col">
                                <p className="text-md mb-1">IMEI1</p>
                                <p className="text-md mb-0">{data.imei1} / 01</p>
                                <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                    <div className="bg-white px-14 w-full h-16 flex items-center overflow-hidden">
                                        <Barcode value={data.imei1} format="CODE128" width={1.8} height={67} displayValue={false} />
                                    </div>
                                </div>
                            </div>
                            
                            {/* IMEI2 Section */}
                            <div className="mb-2 flex flex-col">
                                <p className="text-md mb-1">IMEI2</p>
                                <p className="text-md mb-0">{data.imei2} / 02</p>
                                <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                    <div className="bg-white px-14 w-full h-16 flex items-center overflow-hidden">
                                        <Barcode value={data.imei2} format="CODE128" width={1.8} height={67} displayValue={false} />
                                    </div>
                                </div>
                            </div>
                            
                            {/* SN Section if applicable */}
                            {data.sn && (
                            <div className="mb-0 flex flex-col">
                                <p className="text-md mb-1">SN</p>
                                <p className="text-md mb-3">{data.sn || "No SN value"}</p>
                                <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                    <div className="bg-white px-16 w-full h-16 flex items-center overflow-hidden">
                                        <Barcode value={data.sn || "NO_SN"} format="CODE128" width={5.5} height={295} displayValue={false} />
                                    </div>
                                </div>
                            </div>
                            )}
                            
                            {/* OK button */}
                            <div className="mt-0 mb-5 text-center">
                                <p className="text-lg font-bold">OK</p>
                            </div>
                        </div>
                        {/* Android navigation bar */}
                        <div className={`flex justify-center space-x-24 mt-8 text-2xl ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                            <HiBars3 />
                            <IoRadioButtonOn />
                            <IoIosArrowBack />
                        </div>
                    </div>
                </div>
            );
        }
        
        // iOS-style frame for EID option - now using the stored staticTime from data (MULTIPLE)
        return (
            <div id={`barcode-${index}-phone`} className="max-w-md mx-auto">
                <div className={`${isDarkMode ? 'bg-black' : 'bg-white'} rounded-none overflow-hidden border-6 ${isDarkMode ? 'border-black' : 'border-gray-200'} relative shadow-xl`}>
                    {/* Status bar - using the stored time from the barcode data */}
                    <div className={`${isDarkMode ? 'bg-black text-white' : 'bg-zinc-50 text-black'} py-1 px-4 flex justify-between items-center text-xs`}>
                        <div className="text-base font-semibold">{data.staticTime}</div>
                        <div className="flex items-center space-x-1">
                            <span className="mt-1 text-lg text-gray-500">•••• </span>
                            <IoIosWifi className="text-sm"/>
                            <IoIosBatteryFull className="text-3xl"/>
                        </div>
                    </div>

                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-neutral-900' : 'bg-stone-300'} text-white text-center flex justify-center items-center ml-5 h-2 rounded-t-xl w-[90%]`}>
                            <p className="hidden">HELLO</p>
                        </div>
                    </div>
                    
                    {/* Cancel button multiple */}
                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-zinc-900 text-blue-500 border-zinc-800' : 'bg-white text-blue-600 border-white'} p-4 rounded-t-2xl text-left text-base shadow-sm border-t-[0.05px] shadow-md`}>
                            {localization[language].cancel}
                        </div>
                    </div>
                    
                    {/* Device Info content */}
                    <div className={`${isDarkMode ? 'bg-zinc-900 text-white' : 'bg-white text-black'} mt-[-2px] px-4 pb-12 pt-4 flex flex-col items-center`}>
                        <h1 className="text-3xl font-bold mb-12 text-center">{localization[language].deviceInfo}</h1>
                        
                        {data.eid && (
                            <div className="mb-8 flex flex-col items-center">
                                <div className="flex text-center space-x-1 px-2">
                                    <p className="text-base mb-3 text-center">EID</p>
                                    <p className="text-base mb-3 text-center">{data.eid}</p>
                                </div>
                                <Barcode className="mt-4" value={data.eid} format="CODE128" width={1.2} height={40} displayValue={false} />
                            </div>
                        )}
                        
                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">IMEI1 {data.imei1}</p>
                            <Barcode className="mt-3" value={data.imei1} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>

                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">IMEI2 {data.imei2}</p>
                            <Barcode className="mt-3" value={data.imei2} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>
                        
                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">MEID {data.meid}</p>
                            <Barcode className="mt-3" value={data.meid} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>
                        
                        {/* Home indicator */}
                        <div className="flex justify-center mt-12">
                            <div className={`w-32 h-1 ${isDarkMode ? 'bg-gray-400' : 'bg-gray-300'} rounded-full mt-4`}></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="workspace-barcode-subpage space-y-5">
            <div className="workspace-barcode-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-xl font-semibold mb-4">Generate Multiple Barcodes</h2>
                
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
                        {error}
                    </div>
                )}
                
                {/* Display validation error if any */}
                {validationError && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
                        {validationError}
                    </div>
                )}
                
                <form onSubmit={handleSubmit} className="text-sm">
                    <div className="mb-4">
                        <label className="block"> {localization[language].language} <span className="text-red-600">*</span></label>
                        <select 
                            value={language} 
                            onChange={(e) => setLanguage(e.target.value)} 
                            className="w-full border rounded p-2"
                        >
                            {languages.map((lang) => (
                                <option key={lang} value={lang}>{lang}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="mb-4">
                        <label className="block">IMEI/IMEI2 List <span className="text-red-600">*</span></label>
                        <textarea
                            className="w-full p-2 border rounded min-h-[150px]"
                            value={imeiList}
                            onChange={(e) => setImeiList(e.target.value)}
                            placeholder={`Example format:
123456789012345
987654321098765

111222333444555
666777888999000`}
                        />
                        <p className="text-sm text-gray-500 mt-1">
                            Enter IMEI pairs separated by line breaks. Each pair should be separated by an empty line.
                        </p>
                    </div>
                    
                    <div className="mb-6">
                        <label className="block mb-2">Select one option <span className="text-red-600">*</span></label>
                        <div className="space-y-4">
                            {/* Radio button for EID option */}
                            <div>
                                <label className="flex items-center">
                                    <input 
                                        type="radio" 
                                        name="generationOption"
                                        value="eid"
                                        checked={selectedOption === "eid"} 
                                        onChange={() => handleOptionChange("eid")}
                                        className="mr-2"
                                    />
                                    Generate EID
                                </label>
                                <p className="text-sm text-gray-500 ml-6">Generate a random EID for iOS devices</p>
                            </div>
                            
                            {/* Radio button for SN option */}
                            <div>
                                <label className="flex items-center">
                                <input 
                                        type="radio" 
                                        name="generationOption"
                                        value="sn"
                                        checked={selectedOption === "sn"} 
                                        onChange={() => handleOptionChange("sn")}
                                        className="mr-2"
                                    />
                                    Generate SN
                                </label>
                                <p className="text-sm text-gray-500 ml-6">Generate a random SN for Android devices</p>
                            </div>
                        </div>
                    </div>
                    
                    <button 
                        type="submit" 
                        className={`w-full py-2 rounded ${
                            coins > 0 ? "bg-green-600 text-white" : "bg-gray-400 text-gray-700 cursor-not-allowed"
                        }`}
                        disabled={coins <= 0}
                    >
                        {coins > 0 ? localization[language].submit : localization[language].coinsNotEnough}
                    </button>
                </form>

                {allGeneratedBarcodes.length > 0 && (
                    <div className="mt-6" ref={barcodesContainerRef}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">Barcodes ({allGeneratedBarcodes.length})</h3>
                            
                            <div className="flex items-center space-x-4">
                                {/* Theme toggle switch */}
                                <div className="flex items-center">
                                    <span className="mr-2 text-sm font-medium">Light</span>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={darkMode} 
                                            onChange={toggleTheme}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                    </label>
                                    <span className="ml-2 text-sm font-medium">Dark</span>
                                </div>
                                
                                <button 
                                    className="px-4 py-2 bg-green-500 text-white rounded flex items-center"
                                    onClick={downloadAllBarcodes}
                                    disabled={isProcessing}
                                >
                                    {isProcessing ? (
                                        <span>Processing...</span>
                                    ) : (
                                        <span>Download All as ZIP</span>
                                    )}
                                </button>
                            </div>
                        </div>
                        
                        {allGeneratedBarcodes.map((data, index) => (
                            <div key={index} className="mb-10 pb-10 border-b border-gray-300">
                                <h4 className="text-md font-medium mb-3">Barcode #{index + 1}: {data.imei1}</h4>
                                
                                <PhoneFrameDisplay data={data} index={index} />
                                
                                <div className="mt-4 flex justify-center">
                                    <button 
                                        className="px-4 py-2 bg-green-500 text-white rounded"
                                        onClick={() => downloadSingleBarcode(index)}
                                    >
                                        Download Barcode
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MultipleBarcode;